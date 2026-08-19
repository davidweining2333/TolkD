# Realtime voice provider options

Research snapshot: 2026-08-18. Recheck model names, regions, pricing, and client-auth rules before release.

## Recommended first provider: OpenAI Realtime API

OpenAI provides native speech-to-speech realtime models, including `gpt-realtime` and a lower-cost `gpt-realtime-mini` option. The Realtime API supports WebRTC and WebSocket transports, streamed audio, voice activity detection, transcript events, and response interruption.

Official references:

- https://platform.openai.com/docs/guides/realtime
- https://platform.openai.com/docs/models/gpt-realtime

Tolk policy: the user enters an OpenAI API key. Tolk stores it using Android Keystore and sends requests directly to OpenAI. A standard user key can create a short-lived realtime client secret where supported; the temporary secret stays in memory only. Tolk never operates a shared token service.

## Other viable providers

### Google Gemini Live API

Gemini Live provides low-latency bidirectional voice and supports native audio models, interruption, voice activity detection, and WebSocket sessions. It is a strong second adapter for BYOK users.

Official reference: https://ai.google.dev/gemini-api/docs/live

### Azure Voice Live API

Azure Voice Live combines speech recognition, generative models, and speech synthesis into a low-latency voice-agent API. It is most relevant for users who already manage Azure credentials and deployments.

Official reference: https://learn.microsoft.com/azure/ai-services/speech-service/voice-live

### Composed pipelines

Providers that expose only streaming ASR, text LLM, and streaming TTS can still support automatic turn-taking, but latency and interruption behavior are usually worse than a native speech-to-speech model. They should implement a separate composed provider adapter rather than leak those details into the UI.

## Capability matrix

| Provider | Native realtime speech | Barge-in | BYOK direct | Initial priority |
| --- | --- | --- | --- | --- |
| OpenAI Realtime | Yes | Yes | Yes | 1 |
| Gemini Live | Yes | Yes | Yes | 2 |
| Azure Voice Live | Yes | Yes | Yes | Later |
| MiMo ASR + Chat + TTS | Composed unless a realtime API is documented | App-managed | Yes | Later |

## Security limitations of pure BYOK

A mobile app cannot make a user-owned long-lived key impossible to extract; Android Keystore greatly reduces accidental exposure but a compromised/rooted device remains outside the trust boundary. Tolk therefore:

- never logs secrets;
- displays only masked key metadata;
- keeps temporary session credentials in memory;
- sends credentials only to the selected provider host;
- allows immediate credential deletion;
- clearly tells users they are billed by the provider.
