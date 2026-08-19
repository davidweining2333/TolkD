import type {
  ConversationStatus,
  ProviderId,
  Scenario,
  TranscriptEntry,
} from '../types/domain';

export interface RealtimeSessionSnapshot {
  status: ConversationStatus;
  transcripts: readonly TranscriptEntry[];
  errorMessage?: string;
}

export interface RealtimeSessionOptions {
  providerId: ProviderId;
  scenario: Scenario;
  voice?: string;
}

export type SessionListener = (snapshot: RealtimeSessionSnapshot) => void;

export interface RealtimeSession {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  interrupt(): Promise<void>;
  subscribe(listener: SessionListener): () => void;
}

export interface RealtimeProvider {
  createSession(options: RealtimeSessionOptions): Promise<RealtimeSession>;
}
