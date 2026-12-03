import { create } from "zustand";
import { devtools } from "zustand/middleware";

import type { AppStore } from "./types";
import { createAudioSlice } from "./slices/audioSlice";
import { createSettingSlice } from "./slices/settingSlice";

export const useAppStore = create<AppStore>()(
	devtools(
		(...args) => ({
			...createAudioSlice(...args),
			...createSettingSlice(...args),
		}),
		{ name: "AppStore" },
	),
);
