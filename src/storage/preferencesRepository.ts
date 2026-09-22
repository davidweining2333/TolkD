import type {ProviderId} from '../types/domain';

export interface AppPreferences {
  providerId: ProviderId;
  useMockTransport: boolean;
}

const DEFAULT_PREFERENCES: AppPreferences = {
  providerId: 'openai',
  useMockTransport: true,
};

export interface PreferencesRepository {
  load(): Promise<AppPreferences>;
  save(preferences: Partial<AppPreferences>): Promise<AppPreferences>;
}

/**
 * Non-secret preferences only. Never store API keys here.
 * Swap the backing store for AsyncStorage/SQL after the native shell lands.
 */
export class MemoryPreferencesRepository implements PreferencesRepository {
  private preferences: AppPreferences = {...DEFAULT_PREFERENCES};

  async load(): Promise<AppPreferences> {
    return {...this.preferences};
  }

  async save(preferences: Partial<AppPreferences>): Promise<AppPreferences> {
    this.preferences = {...this.preferences, ...preferences};
    return {...this.preferences};
  }
}

export const preferencesRepository = new MemoryPreferencesRepository();
