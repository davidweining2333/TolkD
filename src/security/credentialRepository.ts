import * as Keychain from 'react-native-keychain';

import type {CredentialSummary, ProviderId} from '../types/domain';

const SERVICE_PREFIX = 'com.davidt.tolk.provider';

function serviceName(providerId: ProviderId): string {
  return `${SERVICE_PREFIX}.${providerId}`;
}

export interface CredentialRepository {
  get(providerId: ProviderId): Promise<string | null>;
  getSummary(providerId: ProviderId): Promise<CredentialSummary>;
  save(providerId: ProviderId, apiKey: string): Promise<void>;
  remove(providerId: ProviderId): Promise<void>;
}

export class KeychainCredentialRepository implements CredentialRepository {
  async get(providerId: ProviderId): Promise<string | null> {
    const credential = await Keychain.getGenericPassword({
      service: serviceName(providerId),
    });

    return credential ? credential.password : null;
  }

  async getSummary(providerId: ProviderId): Promise<CredentialSummary> {
    const apiKey = await this.get(providerId);

    if (!apiKey) {
      return {configured: false};
    }

    const suffix = apiKey.slice(-4);
    return {configured: true, maskedValue: `•••• ${suffix}`};
  }

  async save(providerId: ProviderId, apiKey: string): Promise<void> {
    const normalizedKey = apiKey.trim();

    if (!normalizedKey) {
      throw new Error('Enter an API key before saving.');
    }

    await Keychain.setGenericPassword(providerId, normalizedKey, {
      service: serviceName(providerId),
      accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  }

  async remove(providerId: ProviderId): Promise<void> {
    await Keychain.resetGenericPassword({service: serviceName(providerId)});
  }
}

export const credentialRepository = new KeychainCredentialRepository();
