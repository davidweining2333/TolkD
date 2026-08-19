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

## Milestone 1 — OpenAI realtime vertical slice

- Capture 24 kHz mono PCM from the Android microphone.
- Connect to the OpenAI Realtime API with the user's own key.
- Stream microphone chunks and play response audio incrementally.
- Display user and assistant transcript deltas.
- Implement server VAD and barge-in.
- Stop response playback immediately when the user interrupts.

Success criterion: start a session, speak naturally, hear a streamed reply, and interrupt it without restarting the session.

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

Install Node.js 20+, JDK 17, and Android Studio. Generate the React Native 0.81 Android shell using the official Community CLI, set application ID `com.davidt.tolk`, install dependencies, and run `npm run typecheck` before device testing.
