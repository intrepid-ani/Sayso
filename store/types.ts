import type { StateCreator } from "zustand";
import type { LiveManager } from "@/services/liveManager";
import { ConnectionState, TranscriptItem } from "@/types";

export interface ISettingStore {
	languageCode: string;
	voice: string;
	converstionTopic: string;
	skillLevel: string;

	setLanguage: (languageCode: string) => void;
	setVoice: (voice: string) => void;
	setConverstaionTopic: (topic: string) => void;
	setSkillLevel: (skillLevel: string) => void;
}

export interface IAudioStore {
	connectionState: ConnectionState;
	liveManager: LiveManager | null;
	error: null | string[];
	isMuted: boolean;
	transcripts: TranscriptItem[];
	token: string;

	toggleMuted: () => void;
	setConnectionState: (state: ConnectionState) => void;
	disconnect: () => Promise<void>;
	connect: (deviceId?: string) => Promise<void>;
	setToken: () => Promise<void>;
}

export type AppStore = IAudioStore & ISettingStore;

export type StoreSlice<T> = StateCreator<
	AppStore,
	[["zustand/devtools", never]],
	[],
	T
>;
