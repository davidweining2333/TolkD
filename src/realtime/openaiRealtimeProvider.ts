import type {
  RealtimeProvider,
  RealtimeSession,
  RealtimeSessionOptions,
  RealtimeSessionSnapshot,
  SessionListener,
} from './contracts';
import type {AudioTransport} from './audioTransport';
import {NullAudioTransport} from './audioTransport';
import {createOpenAIRealtimeClientSecret} from '../providers/openaiRealtimeBootstrap';
import type {CredentialRepository} from '../security/credentialRepository';
import type {ProviderId, Speaker, TranscriptEntry} from '../types/domain';

const REALTIME_WS_URL = 'wss://api.openai.com/v1/realtime';

export interface OpenAIRealtimeProviderDeps {
  credentials: CredentialRepository;
  audioTransport?: AudioTransport;
  model?: string;
  voice?: string;
}

type WebSocketLike = {
  send(data: string): void;
  close(code?: number, reason?: string): void;
  onopen: ((event?: unknown) => void) | null;
  onmessage: ((event: {data: unknown}) => void) | null;
  onerror: ((event?: unknown) => void) | null;
  onclose: ((event?: {reason?: string}) => void) | null;
};

type WebSocketConstructor = new (
  url: string,
  protocols?: string | string[],
  options?: {headers?: Record<string, string>},
) => WebSocketLike;

function resolveWebSocketCtor(): WebSocketConstructor {
  const ctor = (globalThis as {WebSocket?: WebSocketConstructor}).WebSocket;
  if (!ctor) {
    throw new Error('WebSocket is not available in this runtime.');
  }
  return ctor;
}

class OpenAIRealtimeSession implements RealtimeSession {
  private listeners = new Set<SessionListener>();
  private socket: WebSocketLike | null = null;
  private snapshot: RealtimeSessionSnapshot = {
    status: 'idle',
    transcripts: [],
  };
  private transcriptById = new Map<string, TranscriptEntry>();
  private readonly audioTransport: AudioTransport;
  private readonly model: string;
  private readonly voice: string;

  constructor(
    private readonly options: RealtimeSessionOptions,
    private readonly deps: OpenAIRealtimeProviderDeps,
  ) {
    this.audioTransport = deps.audioTransport ?? new NullAudioTransport();
    this.model = deps.model ?? 'gpt-realtime-mini';
    this.voice = options.voice ?? deps.voice ?? 'marin';
  }

  async connect(): Promise<void> {
    if (this.socket) {
      return;
    }

    this.publish({status: 'connecting', transcripts: []});

    const apiKey = await this.deps.credentials.get('openai' as ProviderId);
    if (!apiKey) {
      throw new Error('OpenAI API key is missing. Save one in API settings first.');
    }

    const secret = await createOpenAIRealtimeClientSecret(apiKey, this.model, this.voice);
    const WebSocketCtor = resolveWebSocketCtor();
    const url = `${REALTIME_WS_URL}?model=${encodeURIComponent(this.model)}`;

    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const socket = new WebSocketCtor(url, undefined, {
        headers: {
          Authorization: `Bearer ${secret.value}`,
          'OpenAI-Beta': 'realtime=v1',
        },
      });
      this.socket = socket;

      const fail = (message: string) => {
        if (settled) {
          return;
        }
        settled = true;
        this.socket = null;
        reject(new Error(message));
      };

      socket.onopen = () => {
        if (settled) {
          return;
        }
        settled = true;
        this.sendSessionUpdate();
        resolve();
      };

      socket.onerror = () => {
        fail('OpenAI realtime connection failed.');
      };

      socket.onclose = () => {
        if (this.socket !== socket) {
          return;
        }
        this.socket = null;
        if (this.snapshot.status !== 'idle' && this.snapshot.status !== 'error') {
          this.publish({...this.snapshot, status: 'idle'});
        }
      };

      socket.onmessage = event => {
        this.handleServerEvent(event.data);
      };
    });

    try {
      await this.audioTransport.startCapture(chunk => this.streamMicChunk(chunk));
    } catch {
      // Capture stays optional until the native shell is wired.
    }

    this.publish({
      status: 'listening',
      transcripts: this.orderedTranscripts(),
    });
  }

  async disconnect(): Promise<void> {
    const socket = this.socket;
    this.publish({...this.snapshot, status: 'disconnecting'});

    try {
      await this.audioTransport.stopCapture();
      await this.audioTransport.stopPlayback();
    } catch {
      // Ignore transport cleanup failures during teardown.
    }

    if (socket) {
      this.socket = null;
      socket.close(1000, 'client_disconnect');
    }

    this.publish({
      status: 'idle',
      transcripts: this.orderedTranscripts(),
    });
  }

  async interrupt(): Promise<void> {
    await this.audioTransport.stopPlayback();
    this.socket?.send(JSON.stringify({type: 'response.cancel'}));
    this.publish({...this.snapshot, status: 'listening'});
  }

  subscribe(listener: SessionListener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot);
    return () => this.listeners.delete(listener);
  }

  private sendSessionUpdate(): void {
    this.socket?.send(
      JSON.stringify({
        type: 'session.update',
        session: {
          type: 'realtime',
          model: this.model,
          instructions: this.options.scenario.systemPrompt,
          audio: {
            input: {
              format: {type: 'audio/pcm', rate: 24000},
              turn_detection: {type: 'server_vad'},
            },
            output: {
              format: {type: 'audio/pcm', rate: 24000},
              voice: this.voice,
            },
          },
        },
      }),
    );
  }

  private streamMicChunk(chunk: Uint8Array): void {
    if (!this.socket || chunk.byteLength === 0) {
      return;
    }

    const payload = chunk.buffer.slice(chunk.byteOffset, chunk.byteOffset + chunk.byteLength);
    this.socket.send(
      JSON.stringify({
        type: 'input_audio_buffer.append',
        audio: base64Encode(payload as ArrayBuffer),
      }),
    );
  }

  private handleServerEvent(raw: unknown): void {
    if (typeof raw !== 'string') {
      return;
    }

    let event: {type?: string; [key: string]: unknown};
    try {
      event = JSON.parse(raw) as {type?: string; [key: string]: unknown};
    } catch {
      return;
    }

    switch (event.type) {
      case 'input_audio_buffer.speech_started':
        this.publish({...this.snapshot, status: 'thinking'});
        break;
      case 'input_audio_buffer.speech_stopped':
        this.publish({...this.snapshot, status: 'thinking'});
        break;
      case 'response.created':
        this.publish({...this.snapshot, status: 'speaking'});
        break;
      case 'response.audio_transcript.delta':
      case 'response.output_audio_transcript.delta':
        this.mergeTranscriptDelta('assistant', 'assistant-response', event.delta);
        this.publish({...this.snapshot, status: 'speaking', transcripts: this.orderedTranscripts()});
        break;
      case 'conversation.item.input_audio_transcription.completed':
        this.mergeTranscriptDelta('user', String(event.item_id ?? `user-${Date.now()}`), event.transcript);
        this.publish({...this.snapshot, status: 'thinking', transcripts: this.orderedTranscripts()});
        break;
      case 'response.done':
        this.finalizeTranscript('assistant-response');
        this.publish({...this.snapshot, status: 'listening', transcripts: this.orderedTranscripts()});
        break;
      case 'input_audio_buffer.audio':
        break;
      case 'response.audio.delta': {
        const audio = event.delta;
        if (typeof audio === 'string') {
          void this.audioTransport.playChunk(base64Decode(audio));
        }
        break;
      }
      case 'error': {
        const message =
          typeof event.error === 'object' && event.error && 'message' in event.error
            ? String((event.error as {message?: unknown}).message ?? 'OpenAI realtime error.')
            : 'OpenAI realtime error.';
        this.publish({
          status: 'error',
          transcripts: this.orderedTranscripts(),
          errorMessage: message,
        });
        break;
      }
      default:
        break;
    }
  }

  private mergeTranscriptDelta(speaker: Speaker, id: string, delta: unknown): void {
    if (typeof delta !== 'string' && typeof delta !== 'number') {
      return;
    }

    const incoming = String(delta);
    const existing = this.transcriptById.get(id);
    const text = existing ? `${existing.text}${incoming}` : incoming;
    this.transcriptById.set(id, {
      id,
      speaker,
      text,
      isFinal: false,
    });
  }

  private finalizeTranscript(id: string): void {
    const existing = this.transcriptById.get(id);
    if (!existing) {
      return;
    }
    this.transcriptById.set(id, {...existing, isFinal: true});
  }

  private orderedTranscripts(): TranscriptEntry[] {
    return [...this.transcriptById.values()];
  }

  private publish(snapshot: RealtimeSessionSnapshot): void {
    this.snapshot = snapshot;
    this.listeners.forEach(listener => listener(snapshot));
  }
}

export class OpenAIRealtimeProvider implements RealtimeProvider {
  constructor(private readonly deps: OpenAIRealtimeProviderDeps) {}

  async createSession(options: RealtimeSessionOptions): Promise<RealtimeSession> {
    return new OpenAIRealtimeSession(options, this.deps);
  }
}

const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function base64Encode(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let output = '';
  for (let index = 0; index < bytes.length; index += 3) {
    const byte0 = bytes[index];
    const byte1 = index + 1 < bytes.length ? bytes[index + 1] : undefined;
    const byte2 = index + 2 < bytes.length ? bytes[index + 2] : undefined;

    const triplet =
      (byte0 << 16) |
      ((byte1 ?? 0) << 8) |
      (byte2 ?? 0);

    output += BASE64_ALPHABET[(triplet >> 18) & 63];
    output += BASE64_ALPHABET[(triplet >> 12) & 63];
    output += byte1 === undefined ? '=' : BASE64_ALPHABET[(triplet >> 6) & 63];
    output += byte2 === undefined ? '=' : BASE64_ALPHABET[triplet & 63];
  }
  return output;
}

function base64Decode(value: string): Uint8Array {
  const cleaned = value.replace(/[^A-Za-z0-9+/=]/g, '');
  const padding = cleaned.endsWith('==') ? 2 : cleaned.endsWith('=') ? 1 : 0;
  const byteLength = Math.floor((cleaned.length * 3) / 4) - padding;
  const output = new Uint8Array(byteLength);

  let outputIndex = 0;
  for (let index = 0; index < cleaned.length; index += 4) {
    const chunk = cleaned.slice(index, index + 4);
    const c0 = BASE64_ALPHABET.indexOf(chunk[0] ?? 'A');
    const c1 = BASE64_ALPHABET.indexOf(chunk[1] ?? 'A');
    const c2 = chunk[2] === '=' || chunk[2] === undefined ? -1 : BASE64_ALPHABET.indexOf(chunk[2]);
    const c3 = chunk[3] === '=' || chunk[3] === undefined ? -1 : BASE64_ALPHABET.indexOf(chunk[3]);
    const triplet = (c0 << 18) | (c1 << 12) | ((c2 < 0 ? 0 : c2) << 6) | (c3 < 0 ? 0 : c3);

    if (outputIndex < byteLength) {
      output[outputIndex] = (triplet >> 16) & 255;
      outputIndex += 1;
    }
    if (c2 >= 0 && outputIndex < byteLength) {
      output[outputIndex] = (triplet >> 8) & 255;
      outputIndex += 1;
    }
    if (c3 >= 0 && outputIndex < byteLength) {
      output[outputIndex] = triplet & 255;
      outputIndex += 1;
    }
  }

  return output;
}
