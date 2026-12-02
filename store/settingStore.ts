import {
	AVAILABLE_LANGUAGES,
	AVAILABLE_PROFICIENCY_LEVELS,
	AVAILABLE_TOPICS,
	AVAILABLE_VOICES,
} from "@/lib/constants";
import { create } from "zustand";
import { devtools } from "zustand/middleware";

export interface ISettingStore {
	languageCode: string;
	setLanguage: (languageCode: string) => void;

	// voice
	voice: string;
	setVoice: (voice: string) => void;

	// Topic
	converstionTopic: string;
	setConverstaionTopic: (voice: string) => void;

	// skill
	skillLevel: string;
	setSkillLevel: (skillLevel: string) => void;
}

export const useSettingStore = create<ISettingStore>()(
	devtools((set) => ({
		languageCode: AVAILABLE_LANGUAGES[0].code,
		voice: AVAILABLE_VOICES[0].name,
		converstionTopic: AVAILABLE_TOPICS[0],
		skillLevel: AVAILABLE_PROFICIENCY_LEVELS[0].label,

		setConverstaionTopic: (topic: string) =>
			set({ converstionTopic: topic }),

		setLanguage: (languageCode: string) => set({ languageCode }),
		setVoice: (voice: string) => set({ voice }),
		setSkillLevel: (skillLevel: string) => set({ skillLevel }),
	})),
);
