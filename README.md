# Tolk

> Internal project code: `davidT`

Tolk is an Android-first, BYOK English conversation app focused on natural realtime speaking practice rather than lessons, scores, or forced correction.

## Product loop

1. Choose a scenario.
2. Configure a supported provider with your own API key.
3. Start a low-latency voice session.
4. Speak naturally and interrupt the assistant when needed.
5. Keep transcripts and session history on the device.

## Security stance

- Tolk never ships a built-in provider key.
- Users pay their chosen provider directly.
- Credentials are stored with Android Keystore through `react-native-keychain`.
- Keys are sent only to the selected provider and are never written to logs or chat history.
- OpenAI/Gemini realtime sessions should use short-lived client credentials when the provider supports them.

## Current milestone

The first source milestone includes:

- scenario selection;
- provider capability catalog;
- BYOK settings UI and secure credential repository;
- realtime-session contracts;
- an OpenAI ephemeral-token bootstrap adapter;
- an OpenAI Realtime provider adapter (WebSocket + transcript/barge-in mapping), gated by `NATIVE_AUDIO_READY`;
- a mock realtime session with streaming transcripts and interrupt;
- non-secret preference storage and a provider factory used when starting a conversation;
- a Live conversation UI state machine ready for native audio transport.

JS dependencies install and `npm run typecheck` pass on this workstation. JDK 17 / Android Studio / Android SDK are still required before the native shell and real microphone path can be verified.

## Local setup

Package manager: **pnpm** (`.npmrc` sets `node-linker=hoisted` so React Native autolinking and Gradle keep a flat `node_modules`).

```bash
# Windows (no interactive windows): use node + pnpm.cjs if pnpm is not on PATH
pnpm install
pnpm typecheck
pnpm android
```

The Android native shell lives in `android/` with applicationId `com.davidt.tolk`. JDK 17 and Android SDK are required for device builds.

See [docs/DEVELOPMENT_PLAN.md](docs/DEVELOPMENT_PLAN.md) and [docs/REALTIME_PROVIDERS.md](docs/REALTIME_PROVIDERS.md).

