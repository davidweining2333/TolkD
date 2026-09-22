import {MockRealtimeProvider} from './mockRealtimeProvider';
import {OpenAIRealtimeProvider} from './openaiRealtimeProvider';
import type {RealtimeProvider} from './contracts';
import type {CredentialRepository} from '../security/credentialRepository';
import {getProvider} from '../providers/catalog';
import type {ProviderId} from '../types/domain';

/**
 * Flip to true only after the Android PCM audio shell is verified.
 * Until then, sessions stay on the mock transport so we do not burn provider quota.
 */
export const NATIVE_AUDIO_READY = false;

export type ResolvedProviderKind = 'mock' | 'openai' | 'gemini' | 'azure';

export interface ResolvedProvider {
  provider: RealtimeProvider;
  kind: ResolvedProviderKind;
  banner: string;
}

export interface ResolveProviderOptions {
  providerId: ProviderId;
  credentials: CredentialRepository;
  useMockTransport: boolean;
}

export async function resolveRealtimeProvider(
  options: ResolveProviderOptions,
): Promise<ResolvedProvider> {
  const {providerId, credentials, useMockTransport} = options;
  const definition = getProvider(providerId);
  const mockProvider = new MockRealtimeProvider();

  if (useMockTransport || !NATIVE_AUDIO_READY) {
    return {
      provider: mockProvider,
      kind: 'mock',
      banner: 'Development transport: mock realtime session until the Android PCM audio shell is ready.',
    };
  }

  const apiKey = await credentials.get(providerId);

  if (!apiKey) {
    return {
      provider: mockProvider,
      kind: 'mock',
      banner: `No ${definition.name} API key saved. Using mock transport. Open API settings to add your key.`,
    };
  }

  if (!definition.supportsNativeRealtime || definition.status === 'planned') {
    return {
      provider: mockProvider,
      kind: 'mock',
      banner: `${definition.name} adapter is not enabled yet. Falling back to mock transport.`,
    };
  }

  if (providerId === 'openai') {
    return {
      provider: new OpenAIRealtimeProvider({credentials}),
      kind: 'openai',
      banner: 'OpenAI Realtime connected with your device-stored key. Audio path uses the native transport when available.',
    };
  }

  return {
    provider: mockProvider,
    kind: 'mock',
    banner: `${definition.name} is planned. Using mock transport.`,
  };
}
