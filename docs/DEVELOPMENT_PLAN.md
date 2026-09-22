# Tolk development plan

## Product goal

Build an Android-first English speaking companion with natural, interruptible realtime conversation. Tolk is not a teacher: it does not force corrections, scores, or lessons during the conversation.

## Non-negotiable product rules

- BYOK only. Every user supplies and pays for their own provider account.
- Never bundle an API key or route requests through a hidden Tolk key.
- Realtime voice is the primary experience; push-to-talk is a compatibility fallback.
- Keep conversation history local by default.
- Start with three scenarios: Free Talk, Business English, and Tech Interview.

## Milestone 0 — source foundation

- [x] Create the `davidT` internal project directory with display name Tolk.
- [x] Define provider-neutral realtime contracts.
- [x] Define secure credential storage backed by Android Keystore.
- [x] Add provider capability metadata.
- [x] Add scenario prompts.
- [x] Build the first settings and Live conversation UI.
- [ ] Generate and verify the React Native Android native shell.
- [x] Android shell generated: `android/` with applicationId `com.davidt.tolk`, display name Tolk.
- [x] Debug APK builds on this machine (`:app:assembleDebug` BUILD SUCCESSFUL). New Architecture currently `false` pending keychain codegen fix.
- [x] Install JS dependencies and keep `npm run typecheck` green on the source milestone.
- [x] Add provider-neutral audio transport boundary and non-secret preferences repository.
- [x] Wire BYOK resolution into conversation start (factory + mock fallback while native audio is unavailable).

## Milestone 1 — OpenAI realtime vertical slice

- [x] Scaffold OpenAI Realtime provider adapter (ephemeral secret, WebSocket session, transcript/barge-in mapping).
- [ ] Capture 24 kHz mono PCM from the Android microphone.
- [x] Connect path for OpenAI Realtime using the user's own key (enabled after `NATIVE_AUDIO_READY`).
- [ ] Stream microphone chunks and play response audio incrementally.
- [x] Display user and assistant transcript deltas (contract + mock streaming + adapter mapping).
- [ ] Implement server VAD and barge-in on device audio.
- [x] Stop response playback path when the user interrupts (transport cancel + mock interrupt).

Success criterion: start a session, speak naturally, hear a streamed reply, and interrupt it without restarting the session.

**Blocker for on-device M1:** JDK 17 + Android Studio + Android SDK are not installed on this workstation, so the React Native native shell and PCM audio path cannot be generated or verified yet.

## Milestone 2 — resilience

- Add push-to-talk fallback.
- Handle permission denial, expired keys, quota errors, disconnects, and audio-route changes.
- Persist non-secret provider preferences.
- Persist local sessions and transcripts.
- Add explicit transcript deletion and credential removal.

## Milestone 3 — more providers

- Add Gemini Live after the OpenAI transport contract is stable.
- Evaluate Azure Voice Live for enterprise deployments.
- Add text/ASR/TTS composition adapters only for providers without native speech-to-speech.

## Native toolchain prerequisite

Install Node.js 20+, JDK 17, and Android SDK (Studio optional). Use **pnpm** for JS dependencies (`node-linker=hoisted`). Android shell is already in `android/` with applicationId `com.davidt.tolk`. Run `pnpm typecheck` before device testing.
