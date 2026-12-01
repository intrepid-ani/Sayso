// This file is the worker file. This will be executed on seperate thread so that the main thread will handle the frontend tasks

// NOTE: The remaining samples can be flushed, although with this small buffer size, it's not required because at max we will lose 64ms audio data.

const BUFFER_SIZE = 1024; // ~64ms at 16kHz

class AudioProcessor extends AudioWorkletProcessor {
	constructor() {
		super();
		this.buffer = new Float32Array(BUFFER_SIZE);
		this.bufferIndex = 0;
	}

	process(inputs) {
		if (
			!inputs ||
			inputs.length === 0 ||
			!inputs[0] ||
			inputs[0].length === 0
		) {
			return true; // returning a boolean is important.
		}

		const sample = inputs[0][0]; // mono channel
		if (!sample || sample.length === 0) {
			return true;
		}

		for (let i = 0; i < sample.length; i++) {
			this.buffer[this.bufferIndex++] = sample[i];

			if (this.bufferIndex >= BUFFER_SIZE) {
				const chunk = this.buffer.slice(0, BUFFER_SIZE);
				this.port.postMessage(chunk, [chunk.buffer]);
				this.bufferIndex = 0;
			}
		}

		return true;
	}
}

registerProcessor("AudioProcessor", AudioProcessor);
