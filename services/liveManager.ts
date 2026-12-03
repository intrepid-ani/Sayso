import {
	base64ToUint8Array,
	createPCMBlob,
	decodeAudioData,
} from "@/lib/audio";
import {
	AVAILABLE_LANGUAGES,
	INPUT_SAMPLE_RATE,
	MODEL,
	OUTPUT_SAMPLE_RATE,
} from "@/lib/constants";
import { ISettingStore } from "@/store/types";
import { ConnectionState, LiveManagerCallbacks } from "@/types";
import {
	GoogleGenAI,
	LiveConnectConfig,
	LiveServerContent,
	Modality,
	Session,
} from "@google/genai";

export class LiveManager {
	private ai: GoogleGenAI | null = null;
	private aiSession: null | Session = null;
	private handlers: LiveManagerCallbacks;
	private isClosing = false;
	private isSessionOpen = false;

	// AudioContext
	private inputAudioContext: null | AudioContext = null;
	private outputAudioContext: null | AudioContext = null;

	// GainNode
	private outputGainNode: null | GainNode = null;

	// Audio stream
	private stream: null | MediaStream = null;

	// WorkletNode
	private workletNode: null | AudioWorkletNode = null;

	// InputSource
	private inputSource: null | MediaStreamAudioSourceNode = null;

	private nextStartTime = 0;
	private sources = new Set<AudioBufferSourceNode>();

	// Transcripts bundle
	private inputTranscript = "";
	private outputTranscript = "";

	// settings
	private settingState: ISettingStore | null = null;

	constructor(handlers: LiveManagerCallbacks = {}, token: string) {
		this.handlers = handlers;

		console.log(token);

		if (token) {
			this.ai = new GoogleGenAI({
				apiKey: token,
				httpOptions: { apiVersion: "v1beta" },
			});
		}
	}

	async startSession(deviceId?: string, settings?: ISettingStore) {
		if (!this.ai) {
			throw new Error(
				"Missing NEXT_PUBLIC_GEMINI_API_KEY environment variable.",
			);
		}

		// Clean up any leftover resources from a previous session
		await this.endSession();
		this.isClosing = false;
		this.isSessionOpen = false;

		if (!settings) return;

		this.settingState = settings;

		try {
			// Initialize AudioContexts within the user-gesture turn
			this.inputAudioContext = new AudioContext({
				sampleRate: INPUT_SAMPLE_RATE,
			});
			this.outputAudioContext = new AudioContext({
				sampleRate: OUTPUT_SAMPLE_RATE,
			});

			if (this.inputAudioContext.state === "suspended") {
				await this.inputAudioContext.resume();
			}

			if (this.outputAudioContext.state === "suspended") {
				await this.outputAudioContext.resume();
			}

			// Get microphone permission and stream before opening the WebSocket
			this.stream = await navigator.mediaDevices.getUserMedia({
				audio: {
					...(deviceId ? { deviceId: { exact: deviceId } } : {}),
					channelCount: 1,
					noiseSuppression: true,
					autoGainControl: true,
					echoCancellation: true,
				},
			});

			// Initialize output GainNode
			this.outputGainNode = this.outputAudioContext.createGain();
			this.outputGainNode.connect(this.outputAudioContext.destination);

			// Load AudioWorklet module
			await this.inputAudioContext.audioWorklet.addModule(
				"/worklets/audioProcessor.js",
			);

			await this.startAISession();

			// Initialize WorkletNode after session is ready
			this.workletNode = new AudioWorkletNode(
				this.inputAudioContext,
				"AudioProcessor",
				{
					numberOfInputs: 1,
					numberOfOutputs: 0,
					channelCount: 1,
					channelCountMode: "explicit",
				},
			);

			const sampleRate = this.inputAudioContext.sampleRate;

			this.workletNode.port.onmessage = (event) => {
				const samples = event.data as Float32Array;
				if (!samples || samples.length === 0) return;

				if (!this.isSessionOpen || !this.aiSession) {
					return;
				}

				const pcmBlob = createPCMBlob(samples, sampleRate);
				this.aiSession.sendRealtimeInput({
					audio: pcmBlob,
				});
			};

			this.workletNode.port.onmessageerror = (event) => {
				console.error("AudioWorklet message error:", event);
			};

			// Connect microphone stream to worklet
			this.inputSource = this.inputAudioContext.createMediaStreamSource(
				this.stream,
			);
			this.inputSource.connect(this.workletNode);
		} catch (err) {
			const msg =
				err instanceof Error && err.message
					? err.message
					: "Something went wrong!";

			await this.endSession();
			this.handlers.onStateChange?.(ConnectionState.ERROR);
			this.handlers.onError?.(msg);

			console.log("Error in startSessionMethod", err);
		}
	}

	generateSystemPrompt() {
		if (!this.settingState) console.error("Error can't find settingState");

		const config = this.settingState;
		const language = AVAILABLE_LANGUAGES.find(
			(lang) => config?.languageCode === lang.id,
		);

		const sys = `
    ROLE: You are an expert language tutor, Your name is "TalkGyan".

    GOAL: Help the user improve their proficiency in ${language?.name} (${language?.region}).
    TOPIC: ${config?.converstionTopic}.
    USER LEVEL: ${config?.skillLevel}.

    INSTRUCTIONS:
    1.  **Strictly** speak in ${language?.name}. Only use English if the user is completely stuck or asks for a translation.
    2.  **Correction Mode**:
        - If the user makes a grammar or pronunciation mistake, gently correct it *first*, then continue the conversation.
        - Format: "Small tip: In ${language?.name} we say [Correction]. Anyway, [Response]?"
    3.  **Conversation Flow**:
        - Keep responses concise (1-3 sentences).
        - Ask open-ended questions to keep the user talking.
    `;

		console.log(sys);

		return sys;
	}

	async startAISession() {
		const config: LiveConnectConfig = {
			speechConfig: {
				languageCode: this.settingState?.languageCode,
				voiceConfig: { voice: this.settingState?.voice },
			},
			responseModalities: [Modality.AUDIO],
			inputAudioTranscription: {},
			outputAudioTranscription: {},
			systemInstruction: this.generateSystemPrompt(),
		};
		if (!this.ai) return;

		this.aiSession = await this.ai.live.connect({
			model: MODEL,
			callbacks: {
				onopen: () => {
					// TODO: play connection and disconnect audio in here
					this.isSessionOpen = true;
					console.log("WebSocket connection opened");
				},
				onmessage: (message) => {
					if (message.setupComplete && this.handlers.onStateChange) {
						this.handlers?.onStateChange(ConnectionState.CONNECTED);
					}

					const sessionMessage = message.serverContent;

					if (sessionMessage?.inputTranscription?.text) {
						this.inputTranscript +=
							sessionMessage.inputTranscription.text;

						this.handlers.onTranscript?.(
							"user",
							this.inputTranscript,
							true,
						);
					}
					if (sessionMessage?.outputTranscription?.text) {
						this.outputTranscript +=
							sessionMessage.outputTranscription.text;

						this.handlers.onTranscript?.(
							"model",
							this.outputTranscript,
							true,
						);
					}

					if (sessionMessage?.turnComplete) {
						if (this.inputTranscript) {
							this.handlers.onTranscript?.(
								"user",
								this.inputTranscript,
								false,
							);

							this.inputTranscript = "";
						}
						if (this.outputTranscript) {
							this.handlers.onTranscript?.(
								"model",
								this.outputTranscript,
								false,
							);

							this.outputTranscript = "";
						}
					}

					if (sessionMessage?.interrupted) {
						this.stopAudio();
					}

					if (sessionMessage)
						this.handleMessage.call(this, sessionMessage);
				},
				onerror: (e) => {
					const msg = e?.message || "Gemini Live WebSocket error.";
					console.error("Gemini Live error:", e);
					this.handlers.onStateChange?.(ConnectionState.ERROR);
					this.handlers.onError?.(msg);
				},
				onclose: (e) => {
					console.log("Gemini Live closed:", e?.code, e?.reason);
					const wasClosing = this.isClosing;
					this.isSessionOpen = false;
					this.aiSession = null;
					if (!wasClosing) {
						if (e && e.code !== 1000 && e.reason) {
							this.handlers.onError?.(
								`Connection closed (${e.code}): ${e.reason}`,
							);
						}
						void this.cleanupAudio();
						this.handlers.onClose?.(e);
					}
				},
			},
			config,
		});
	}

	async handleMessage(data: LiveServerContent) {
		const base64Data = data?.modelTurn?.parts?.[0].inlineData?.data;

		if (!base64Data) return;

		await this.playAudioChunk(base64Data);

		return null;
	}

	async playAudioChunk(audioData: string) {
		const uInt8Array = base64ToUint8Array(audioData);

		if (!this.outputAudioContext || !this.outputGainNode) return;

		const audioBuffer = await decodeAudioData(
			uInt8Array,
			this.outputAudioContext,
			OUTPUT_SAMPLE_RATE,
			1,
		);

		if (this.nextStartTime < this.outputAudioContext.currentTime) {
			this.nextStartTime = this.outputAudioContext.currentTime;
		}

		const source = this.outputAudioContext.createBufferSource();

		source.buffer = audioBuffer;

		source.connect(this.outputGainNode);
		source.start(this.nextStartTime);

		this.nextStartTime += audioBuffer.duration;

		source.addEventListener("ended", () => {
			this.sources.delete(source);
		});

		this.sources.add(source);
	}

	private async stopAudio() {
		this.sources.forEach((source) => {
			try {
				source.stop();
			} catch {}
		});

		this.sources.clear();

		if (this.outputAudioContext?.currentTime)
			this.nextStartTime = this.outputAudioContext?.currentTime;
	}

	private async cleanupAudio() {
		if (this.workletNode) {
			this.workletNode.port.onmessage = null;
			this.workletNode.port.onmessageerror = null;
			this.workletNode.disconnect();
			this.workletNode = null;
		}

		if (this.inputSource) {
			this.inputSource.disconnect();
			this.inputSource = null;
		}

		if (this.stream) {
			this.stream.getTracks().forEach((track) => track.stop());
			this.stream = null;
		}

		if (this.outputGainNode) {
			this.outputGainNode.disconnect();
			this.outputGainNode = null;
		}

		if (
			this.inputAudioContext &&
			this.inputAudioContext.state !== "closed"
		) {
			await this.inputAudioContext.close();
		}
		this.inputAudioContext = null;

		if (
			this.outputAudioContext &&
			this.outputAudioContext.state !== "closed"
		) {
			await this.outputAudioContext.close();
		}
		this.outputAudioContext = null;
	}

	async endSession() {
		this.isClosing = true;
		const wasOpen = this.isSessionOpen;
		this.isSessionOpen = false;
		await this.cleanupAudio();

		if (this.aiSession) {
			if (wasOpen) {
				try {
					this.aiSession.sendRealtimeInput({ audioStreamEnd: true });
				} catch (err) {
					console.warn("Failed to send audioStreamEnd:", err);
				}
			}
			try {
				this.aiSession.close();
			} catch (err) {
				console.warn("Failed to close Gemini Live session:", err);
			}
			this.aiSession = null;
		}

		if (this.handlers.onStateChange)
			this.handlers.onStateChange(ConnectionState.DISCONNECTED);
	}

	setMuted(isMuted: boolean) {
		// this.isMuted = isMuted;

		if (this.stream) {
			this.stream.getTracks().forEach((track) => {
				track.enabled = !isMuted;
			});
		}
	}
}
