export type PcmChunkListener = (chunk: Uint8Array) => void;

export interface AudioTransport {
  startCapture(onChunk: PcmChunkListener): Promise<void>;
  stopCapture(): Promise<void>;
  playChunk(chunk: Uint8Array): Promise<void>;
  stopPlayback(): Promise<void>;
}

/**
 * Placeholder transport used until the Android PCM capture/playback shell exists.
 * Provider adapters must not assume microphone or speaker I/O is real yet.
 */
export class NullAudioTransport implements AudioTransport {
  async startCapture(_onChunk: PcmChunkListener): Promise<void> {
    // Intentionally empty: native audio shell is not generated yet.
  }

  async stopCapture(): Promise<void> {}

  async playChunk(_chunk: Uint8Array): Promise<void> {}

  async stopPlayback(): Promise<void> {}
}
