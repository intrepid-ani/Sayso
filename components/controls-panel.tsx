"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, MicOff, PhoneOff } from "lucide-react";

import { cn } from "@/lib/utils";
import { ConnectionState } from "@/types";
import { Button } from "@/components/ui/button";
import { MicSelector } from "@/components/ui/mic-selector";
import { useAudioStore } from "@/store/audioStore";

function ControlsPanel() {
	const onStartAudioRef = useRef<HTMLAudioElement>(null);
	const onStopAudioRef = useRef<HTMLAudioElement>(null);
	const { connect, disconnect, connectionState, isMuted, toggleMuted } =
		useAudioStore();

	const [selectedDevice, setSelectedDevice] = useState<string>("");

	// const isMuted = false;

	useEffect(() => {
		// create the AudioContext
		onStartAudioRef.current = new Audio("/sounds/on-start-sound.mp3");
		onStartAudioRef.current.preload = "auto";

		onStopAudioRef.current = new Audio("/sounds/on-stop-sound.mp3");
		onStopAudioRef.current.preload = "auto";
	}, []);

	function playOnStartSound() {
		const audio = onStartAudioRef.current;
		if (!audio) return;

		audio.currentTime = 0;
		audio.play().catch(console.error);
	}

	function playOnStopSound() {
		const audio = onStopAudioRef.current;
		if (!audio) return;

		audio.currentTime = 0;
		audio.play().catch(console.error);
	}

	return (
		<div className="w-full max-w-[90vw] sm:max-w-fit mx-auto transition-all duration-300 ease-in-out">
			<div
				className={cn(
					"flex items-center justify-between sm:justify-center gap-3 sm:gap-4 p-3 sm:p-2",
					"rounded-2xl sm:rounded-full",
					"border",
					"backdrop-blur-xl shadow-xl dark:shadow-black/50",
					"transition-all duration-300",
				)}
			>
				{/* Mic Selector */}
				<div className="flex-1 sm:flex-none min-w-0 sm:px-2 w-50">
					<MicSelector
						value={selectedDevice}
						onValueChange={setSelectedDevice}
						// Pass global mute state here to reflect UI changes in the selector too
						muted={isMuted}
						onMutedChange={() => {
							toggleMuted();
						}}
						disabled={
							connectionState === ConnectionState.CONNECTING
						}
						className="w-4/5"
					/>
				</div>

				<div className="hidden sm:block w-px h-8 mx-1" />

				{/* Action Buttons */}
				<div className="flex items-center gap-2 shrink-0">
					{/* 1. MUTE BUTTON (Visible only when Connected) */}
					{connectionState === ConnectionState.ERROR && (
						<Button
							onClick={() => {}}
							variant={"secondary"}
							size="icon"
							className={cn(
								"h-12 w-12 rounded-full",
								isMuted
									? "bg-red-100 text-red-600 border-red-200 hover:bg-red-200 dark:bg-red-900/20 dark:text-red-500 dark:border-red-900/50"
									: "bg-transparent hover:bg-zinc-100 dark:hover:bg-zinc-800",
							)}
						>
							{isMuted ? (
								<MicOff className="h-5 w-5" />
							) : (
								<Mic className="h-5 w-5" />
							)}
						</Button>
					)}

					{/* 2. CONNECT / DISCONNECT BUTTON */}

					{connectionState !== ConnectionState.CONNECTING &&
					connectionState !== ConnectionState.CONNECTED ? (
						<Button
							onClick={() => {
								connect(selectedDevice || undefined);
								playOnStartSound();
							}}
							size="lg"
							className={cn(
								"rounded-xl sm:rounded-full",
								"h-12 sm:h-11 px-6",
								"bg-primary text-primary-foreground font-semibold",
								"transition-all duration-300 active:scale-95",
							)}
						>
							<Mic className="h-5 w-5 mr-2" />
							<span>Connect</span>
						</Button>
					) : (
						<Button
							onClick={() => {
								disconnect();
								playOnStopSound();
							}}
							disabled={
								connectionState === ConnectionState.CONNECTING
							}
							variant="destructive"
							size="lg"
							className={cn(
								"rounded-xl sm:rounded-full",
								"h-12 sm:h-11 px-6",
								"shadow-md hover:shadow-lg",
								"transition-all duration-300 active:scale-95",
							)}
						>
							{connectionState === ConnectionState.CONNECTING ? (
								<Loader2 className="h-5 w-5 animate-spin mr-2" />
							) : (
								<PhoneOff className="h-5 w-5 mr-2" />
							)}
							<span>
								{connectionState === ConnectionState.CONNECTING
									? "Connecting..."
									: "End"}
							</span>
						</Button>
					)}
				</div>
			</div>
		</div>
	);
}

export default ControlsPanel;
