export interface OpenAIRealtimeClientSecret {
  value: string;
  expiresAt?: number;
}

interface ClientSecretResponse {
  value?: string;
  expires_at?: number;
  client_secret?: {
    value?: string;
    expires_at?: number;
  };
  error?: {
    message?: string;
  };
}

const OPENAI_CLIENT_SECRET_ENDPOINT =
  'https://api.openai.com/v1/realtime/client_secrets';

/**
 * Exchanges the user's own OpenAI key for a short-lived realtime credential.
 * The long-lived key comes from Android Keystore and must never be logged.
 */
export async function createOpenAIRealtimeClientSecret(
  apiKey: string,
  model = 'gpt-realtime-mini',
  voice = 'marin',
): Promise<OpenAIRealtimeClientSecret> {
  if (!apiKey.trim()) {
    throw new Error('OpenAI API key is missing. Save one in API settings first.');
  }

  const response = await fetch(OPENAI_CLIENT_SECRET_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey.trim()}`,
      'Content-Type': 'application/json',
      'OpenAI-Beta': 'realtime=v1',
    },
    body: JSON.stringify({
      session: {
        type: 'realtime',
        model,
        audio: {
          output: {voice},
        },
      },
    }),
  });

  if (!response.ok) {
    throw new Error(describeOpenAIBootstrapError(response.status));
  }

  const payload = (await response.json()) as ClientSecretResponse;
  const value = payload.value ?? payload.client_secret?.value;

  if (!value) {
    throw new Error('OpenAI did not return a realtime client secret.');
  }

  return {
    value,
    expiresAt: payload.expires_at ?? payload.client_secret?.expires_at,
  };
}

function describeOpenAIBootstrapError(status: number): string {
  if (status === 401 || status === 403) {
    return 'OpenAI rejected the API key. Check the saved credential.';
  }
  if (status === 429) {
    return 'OpenAI rate-limited the session setup. Try again shortly.';
  }
  if (status === 404) {
    return 'OpenAI realtime client secret endpoint was not found. Recheck the Realtime API setup path.';
  }
  return `OpenAI session setup failed (HTTP ${status}).`;
}
