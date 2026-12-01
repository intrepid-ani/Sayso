import { INPUT_SAMPLE_RATE } from "@/lib/constants";

export function createPCMBlob(
	data: Float32Array,
	sampleRate: number = INPUT_SAMPLE_RATE,
) {
	// steps to convert from pcm (Float32Array) to int16
	// 1. clamp the data[i] -> restricting a value within a specified minimum and maximum range
	// 2. using the range of Int-16-bit expand the range of the single value

	const int16 = new Int16Array(data.length);
	for (let i = 0; i < data.length; i++) {
		// clamp
		const ele = Math.max(Math.min(data[i], 1), -1);
		int16[i] = ele < 0 ? ele * 32768 : ele * 32767;
	}

	return {
		data: arrayBufferToBase64(int16), // return base64 string
		mimeType: `audio/pcm;rate=${sampleRate}`,
	};
}

export function arrayBufferToBase64(array: Int16Array) {
	const bytes = new Uint8Array(
		array.buffer,
		array.byteOffset,
		array.byteLength,
	);

	let str = "";
	for (let i = 0; i < bytes.length; i++) {
		str += String.fromCharCode(bytes[i]);
	}

	return btoa(str);
}

export function base64ToUint8Array(base64: string): Uint8Array {
	const binaryString = atob(base64);
	const len = binaryString.length;
	const bytes = new Uint8Array(len);
	for (let i = 0; i < len; i++) {
		bytes[i] = binaryString.charCodeAt(i);
	}
	return bytes;
}

export async function decodeAudioData(
	data: Uint8Array,
	ctx: AudioContext,
	sampleRate: number,
	numChannels: number,
): Promise<AudioBuffer> {
	const dataInt16 = new Int16Array(data.buffer);
	const frameCount = dataInt16.length / numChannels;
	const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

	for (let channel = 0; channel < numChannels; channel++) {
		const channelData = buffer.getChannelData(channel);
		for (let i = 0; i < frameCount; i++) {
			channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
		}
	}
	return buffer;
}
