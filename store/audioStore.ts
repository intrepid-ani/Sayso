import { LiveManager } from "@/services/liveManager";
import { ConnectionState } from "@/types";
import { create } from "zustand";
import { devtools } from "zustand/middleware";

interface IAudioStore {
	connectionState: ConnectionState;
	liveManager: LiveManager | null;
	error: null | string[];
	isMuted: boolean;
	toggleMuted: () => void;

	setConnectionState: (state: ConnectionState) => void;

	disconnect: () => Promise<void>;
	connect: (deviceId?: string) => Promise<void>; // Since the UI knows the device ID.
}

export const useAudioStore = create<IAudioStore>()(
	devtools((set, get) => ({
		connectionState: ConnectionState.DISCONNECTED,
		liveManager: null,
		error: null,
		isMuted: false,

		toggleMuted: () => {
			const state = get();

			const prevIsMuted = !state.isMuted;

			set({
				isMuted: prevIsMuted,
			});

			state.liveManager?.setMuted(prevIsMuted);
		},

		setConnectionState: (state: ConnectionState) => {
			set({ connectionState: state });
		},

		connect: async (deviceId?: string) => {
			const state = get();

			if (
				state.connectionState === ConnectionState.CONNECTED ||
				state.connectionState === ConnectionState.CONNECTING
			)
				return;

			set({ connectionState: ConnectionState.CONNECTING, error: null });

			let manager = state.liveManager;
			if (!manager) {
				manager = new LiveManager({
					onError: (message) => {
						set((prev) => ({
							connectionState: ConnectionState.ERROR,
							error: prev.error
								? [...prev.error, message]
								: [message],
						}));
					},
					onClose: () => {
						set((prev) => ({
							connectionState:
								prev.connectionState === ConnectionState.ERROR
									? ConnectionState.ERROR
									: ConnectionState.DISCONNECTED,
						}));
					},

					onStateChange(state) {
						set({ connectionState: state });
					},
				});
				set({ liveManager: manager });
			}

			try {
				await manager.startSession(deviceId);
				set({ connectionState: ConnectionState.CONNECTED });
			} catch (err) {
				const message =
					err instanceof Error
						? err.message
						: "Failed to connect to Gemini Live session.";
				console.error("Connection failed:", err);
				set({
					connectionState: ConnectionState.ERROR,
					error: [message],
				});
			}
		},

		disconnect: async () => {
			const state = get();

			if (state.connectionState === ConnectionState.DISCONNECTED) return;

			await state.liveManager?.endSession();
		},
	})),
);
