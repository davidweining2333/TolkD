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
}

const OPENAI_CLIENT_SECRET_ENDPOINT =
  'https://api.openai.com/v1/realtime/client_secrets';

/**
 * Exchanges the user's own OpenAI key for a short-lived realtime credential.
 * The long-lived key comes from Android Keystore and must never be logged.
 * Recheck the official Realtime API payload before enabling production traffic.
 */
export async function createOpenAIRealtimeClientSecret(
  apiKey: string,
  model = 'gpt-realtime-mini',
): Promise<OpenAIRealtimeClientSecret> {
  const response = await fetch(OPENAI_CLIENT_SECRET_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      session: {
        type: 'realtime',
        model,
        audio: {
          output: {voice: 'marin'},
        },
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI session setup failed (${response.status}).`);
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
