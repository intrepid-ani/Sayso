import {
	AVAILABLE_LANGUAGES,
	AVAILABLE_PROFICIENCY_LEVELS,
	AVAILABLE_TOPICS,
	AVAILABLE_VOICES,
} from "@/lib/constants";

import type { ISettingStore, StoreSlice } from "@/store/types";

export const createSettingSlice: StoreSlice<ISettingStore> = (set) => ({
	languageCode: AVAILABLE_LANGUAGES[0].code,
	voice: AVAILABLE_VOICES[0].name,
	converstionTopic: AVAILABLE_TOPICS[0],
	skillLevel: AVAILABLE_PROFICIENCY_LEVELS[0].label,

	setConverstaionTopic: (topic) => set({ converstionTopic: topic }),

	setLanguage: (languageCode) => set({ languageCode }),

	setVoice: (voice) => set({ voice }),

	setSkillLevel: (skillLevel) => set({ skillLevel }),
});
