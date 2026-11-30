// This file is the worker file. This will be executed on seperate thread so that the main thread will handle the frontend tasks

class AudioProcessor extends AudioWorkletProcessor {
	process(inputs) {
		if (inputs.lenght <= 0) {
			return true; // returning a boolean is important.
		}

		const sample = inputs[0][0]; // mono channel

		const pcm32float = new Float32Array(sample);

		this.port.postMessage(pcm32float);
		return true;
	}
}

registerProcessor("AudioProcessor", AudioProcessor);
