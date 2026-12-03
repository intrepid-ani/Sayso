import { LiveManager } from "@/services/liveManager";
import { ConnectionState } from "@/types";
import type { IAudioStore, StoreSlice } from "@/store/types";

export const createAudioSlice: StoreSlice<IAudioStore> = (set, get) => ({
	connectionState: ConnectionState.DISCONNECTED,
	liveManager: null,
	error: null,
	isMuted: false,
	transcripts: [],
	token: "",

	toggleMuted: () => {
		const isMuted = !get().isMuted;

		set({ isMuted });

		get().liveManager?.setMuted(isMuted);
	},

	setConnectionState: (connectionState) => {
		set({ connectionState });
	},

	connect: async (deviceId) => {
		const { connectionState } = get();

		if (
			connectionState === ConnectionState.CONNECTED ||
			connectionState === ConnectionState.CONNECTING
		)
			return;

		set({
			connectionState: ConnectionState.CONNECTING,
			error: null,
		});

		try {
			await get().setToken();

			const manager = new LiveManager(
				{
					onError: (message) => {
						set((prev) => ({
							connectionState: ConnectionState.ERROR,
							error: [...(prev.error ?? []), message],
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

					onStateChange: (connectionState) => {
						set({ connectionState });
					},

					onTranscript: (sender, text, isPartial) => {
						set((prev) => {
							const transcripts = [...prev.transcripts];

							const index = transcripts.findLastIndex(
								(item) =>
									item.sender === sender && item.isPartial,
							);

							if (index !== -1) {
								transcripts[index] = {
									...transcripts[index],
									text,
									isPartial,
								};
							} else {
								transcripts.push({
									id: crypto.randomUUID(),
									sender,
									text,
									isPartial,
								});
							}

							return { transcripts };
						});
					},
				},
				get().token,
			);

			set({ liveManager: manager });

			// Access settings directly from the shared store.
			await manager.startSession(deviceId, get());

			set({
				connectionState: ConnectionState.CONNECTED,
			});
		} catch (err) {
			set({
				connectionState: ConnectionState.ERROR,
				error: [
					err instanceof Error
						? err.message
						: "Failed to connect to Gemini Live session.",
				],
			});
		}
	},

	disconnect: async () => {
		if (get().connectionState === ConnectionState.DISCONNECTED) return;

		await get().liveManager?.endSession();

		set({ liveManager: null });
	},

	setToken: async () => {
		const response = await fetch("/api/token");

		if (!response.ok) {
			throw new Error("Failed to fetch API token.");
		}

		const result = await response.json();

		if (!result.token?.name) {
			throw new Error("Invalid API token.");
		}

		set({ token: result.token.name });
	},
});
