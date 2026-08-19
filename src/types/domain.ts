export type ProviderId = 'openai' | 'gemini' | 'azure';

export type ConversationStatus =
  | 'idle'
  | 'connecting'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'disconnecting'
  | 'error';

export type Speaker = 'user' | 'assistant';

export interface Scenario {
  id: 'free-talk' | 'business' | 'tech-interview';
  title: string;
  subtitle: string;
  emoji: string;
  systemPrompt: string;
}

export interface ProviderDefinition {
  id: ProviderId;
  name: string;
  realtimeModel: string;
  keyPlaceholder: string;
  supportsNativeRealtime: boolean;
  status: 'ready-next' | 'planned';
}

export interface TranscriptEntry {
  id: string;
  speaker: Speaker;
  text: string;
  isFinal: boolean;
}

export interface CredentialSummary {
  configured: boolean;
  maskedValue?: string;
}
