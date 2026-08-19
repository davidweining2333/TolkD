# Tolk architecture

## Principles

- Android first.
- BYOK only; Tolk does not proxy or subsidize model usage.
- Realtime speech is the primary mode; push-to-talk remains a fallback.
- UI depends on provider-neutral contracts.
- API keys and transcripts have separate storage boundaries.

## Layers

```text
Screens / hooks
    ↓
Conversation controller
    ↓
RealtimeProvider + RealtimeSession
    ↓
OpenAI / Gemini / future adapters
    ↓
Provider API directly
```

## Realtime session lifecycle

```text
idle → connecting → listening ⇄ speaking → disconnecting → idle
                       ↘ error ↗
```

A session emits transcript deltas and turn events. Barge-in calls `interrupt()`, immediately stops local playback, and asks the provider to cancel the current response.

## Credential boundary

`CredentialRepository` stores one credential per provider using Android Keystore-backed secure storage. UI code receives masked metadata; only a provider adapter requests the raw secret immediately before creating a session.

Never put keys in AsyncStorage, source control, logs, analytics, crash reports, or persisted conversation records.

## Transport boundary

Realtime providers expose different transports and event schemas. Provider adapters normalize them into the same session contract. Native microphone capture and speaker playback live behind an `AudioTransport` interface so provider code never depends directly on a React Native audio library.

The first implementation milestone uses a mock realtime session. A production adapter will be enabled only after the native Android audio shell is generated and its PCM capture/playback path is verified.
