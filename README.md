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
- a Live conversation UI state machine ready for native audio transport.

## Local setup

The current workstation does not expose Node/npm, so the official React Native native shell could not be generated yet. Once Node 20+, JDK 17, and Android Studio are available:

```bash
# Generate a temporary RN 0.81 app, then copy its android directory into this project.
npx @react-native-community/cli@latest init TolkNative --version 0.81.0
cp -R TolkNative/android ./android
npm install
npm run android
```

Before committing the generated Android shell, change its package namespace/application ID to `com.davidt.tolk` and verify autolinking for `react-native-keychain`.

See [docs/DEVELOPMENT_PLAN.md](docs/DEVELOPMENT_PLAN.md) and [docs/REALTIME_PROVIDERS.md](docs/REALTIME_PROVIDERS.md).
# TolkD
