import type {ProviderDefinition, ProviderId} from '../types/domain';

export const PROVIDERS: readonly ProviderDefinition[] = [
  {
    id: 'openai',
    name: 'OpenAI Realtime',
    realtimeModel: 'gpt-realtime-mini',
    keyPlaceholder: 'sk-…',
    supportsNativeRealtime: true,
    status: 'ready-next',
  },
  {
    id: 'gemini',
    name: 'Gemini Live',
    realtimeModel: 'Gemini Live native audio',
    keyPlaceholder: 'AIza…',
    supportsNativeRealtime: true,
    status: 'planned',
  },
  {
    id: 'azure',
    name: 'Azure Voice Live',
    realtimeModel: 'Configured Azure deployment',
    keyPlaceholder: 'Azure API key',
    supportsNativeRealtime: true,
    status: 'planned',
  },
];

export function getProvider(providerId: ProviderId): ProviderDefinition {
  const provider = PROVIDERS.find(item => item.id === providerId);

  if (!provider) {
    throw new Error(`Unknown provider: ${providerId}`);
  }

  return provider;
}
