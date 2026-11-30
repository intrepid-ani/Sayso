export function createPCMBlob(data: Float32Array) {
	// steps to convert from pcm (Float32Array) to int16
	// 1. clamp the data[i] -> restricting a value within a specified minimum and maximum range
	// 2. using the range of Int-16-bit expand the range of the single value

	const int16 = new Int16Array(data.length);
	for (let i = 0; i < data.length; i++) {
		// clamp
		const ele = Math.max(Math.min(data[i], 1), -1);
		int16[i] = ele > 0 ? ele * 32767 : ele * 32768;
	}

	return {
		data: arrayBufferToBase64(int16), // return base64 string
		mimeType: "audio/pcm;rate=16000",
	};
}
