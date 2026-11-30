import { INPUT_SAMPLE_RATE } from "@/lib/constants";
import { LiveManager } from "@/services/liveManager";
import { ConnectionState } from "@/types";
import { create } from "zustand";
import { devtools } from "zustand/middleware";

interface IAudioStore {
	connectionState: ConnectionState;
	liveManager: LiveManager | null;
	error: null | string[];

	mediaStream: MediaStream | null;

	connect: (state: IAudioStore) => Promise<void>;
}

export const useAudioStore = create<IAudioStore>()(
	devtools((set, get) => ({
		connectionState: ConnectionState.DISCONNECTED,
		liveManager: null,
		error: null,
		mediaStream: null,

		connect: async () => {
			const state = get();

			if (
				state.connectionState === ConnectionState.CONNECTED ||
				state.connectionState === ConnectionState.CONNECTING
			)
				return;

			set({ error: null });

			// Getting Mic Permission and creating the audio stream
			try {
				state.mediaStream = await navigator.mediaDevices.getUserMedia({
					audio: {
						// sampleRate: INPUT_SAMPLE_RATE,
						channelCount: 1,
						noiseSuppression: true,
						echoCancellation: true,
						autoGainControl: true,
					},
				});
			} catch {
				set({ error: ["Microphone permission denied."] });
			}

			let manager = state.liveManager;
			if (!manager) {
				manager = new LiveManager();
				set({ liveManager: manager });
			}

			manager.startSession();
			return;
		},
	})),
);
