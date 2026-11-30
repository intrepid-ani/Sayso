import { INPUT_SAMPLE_RATE, MODEL, OUTPUT_SAMPLE_RATE } from "@/lib/constants";
import { GoogleGenAI, Modality } from "@google/genai";

export class LiveManager {
	private ai: GoogleGenAI;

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

	constructor() {
		this.ai = new GoogleGenAI({
			apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY,
			httpOptions: { apiVersion: "v1beta" },
		});
	}

	async startSession() {
		const config = { responseModalities: [Modality.AUDIO] };

		await this.ai.live.connect({
			model: MODEL,
			callbacks: {
				onopen: function () {
					console.debug("Opened");
				},
				onmessage: function (message) {
					console.debug(message);
				},
				onerror: function (e) {
					console.debug("Error:", e.message);
				},
				onclose: function (e) {
					console.debug("Close:", e.reason);
				},
			},
			config: config,
		});

		// Initializing the AudioContext.
		this.inputAudioContext = new AudioContext({
			sampleRate: INPUT_SAMPLE_RATE,
		});
		this.outputAudioContext = new AudioContext({
			sampleRate: OUTPUT_SAMPLE_RATE,
		});

		if (this.inputAudioContext.state === "suspended")
			this.inputAudioContext.resume();

		if (this.outputAudioContext.state === "suspended")
			this.outputAudioContext.resume();

		// Getting permission and Initializing the stream
		this.stream = await navigator.mediaDevices.getUserMedia({
			audio: {
				channelCount: 1,
				noiseSuppression: true,
				autoGainControl: true,
				echoCancellation: true,
			},
		});

		// Initializing the gainNode via connecting the gainNode and the outputContext
		this.outputGainNode = this.outputAudioContext.createGain();
		this.outputGainNode.connect(this.outputAudioContext.destination);

		// Add the AudioWorklet
		await this.inputAudioContext.audioWorklet.addModule(
			"/worklets/audioProcessor.js",
		);

		// Initializing the workletNode
		this.workletNode = new AudioWorkletNode(
			this.inputAudioContext,
			"AudioProcessor",
		);

		this.workletNode.port.onmessage = (message) => {
			console.log("Got meesage from the worklet: ", message.data);
		};

		// Connecting to stream
		this.inputSource = this.inputAudioContext.createMediaStreamSource(
			this.stream,
		);

		this.inputSource.connect(this.workletNode);
	}
}
