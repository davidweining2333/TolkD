import {useCallback, useEffect, useRef, useState} from 'react';

import type {RealtimeProvider, RealtimeSession, RealtimeSessionSnapshot} from '../realtime/contracts';
import type {ProviderId, Scenario} from '../types/domain';

type DevSession = RealtimeSession & {
  simulateUserTurn?: (userText?: string) => Promise<void>;
};

const INITIAL_SNAPSHOT: RealtimeSessionSnapshot = {
  status: 'idle',
  transcripts: [],
};

export function useRealtimeConversation(
  provider: RealtimeProvider,
  providerId: ProviderId,
  scenario: Scenario,
) {
  const sessionRef = useRef<RealtimeSession | null>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);
  const [snapshot, setSnapshot] = useState(INITIAL_SNAPSHOT);

  const releaseSession = useCallback(() => {
    unsubscribeRef.current?.();
    unsubscribeRef.current = null;
    sessionRef.current = null;
  }, []);

  const start = useCallback(async () => {
    if (sessionRef.current) {
      return;
    }

    setSnapshot({...INITIAL_SNAPSHOT, status: 'connecting'});

    try {
      const session = await provider.createSession({providerId, scenario});
      sessionRef.current = session;
      unsubscribeRef.current = session.subscribe(setSnapshot);
      await session.connect();
    } catch (error) {
      releaseSession();
      setSnapshot({
        status: 'error',
        transcripts: [],
        errorMessage:
          error instanceof Error ? error.message : 'Unable to start the session.',
      });
    }
  }, [provider, providerId, releaseSession, scenario]);

  const stop = useCallback(async () => {
    const session = sessionRef.current;

    if (!session) {
      return;
    }

    try {
      await session.disconnect();
    } finally {
      releaseSession();
      setSnapshot(current => ({...current, status: 'idle'}));
    }
  }, [releaseSession]);

  const interrupt = useCallback(async () => {
    await sessionRef.current?.interrupt();
  }, []);

  const canSimulateTurn = Boolean(
    (sessionRef.current as DevSession | null)?.simulateUserTurn,
  );

  const simulateTurn = useCallback(async () => {
    const session = sessionRef.current as DevSession | null;
    await session?.simulateUserTurn?.();
  }, []);

  useEffect(() => {
    return () => {
      const session = sessionRef.current;
      releaseSession();
      void session?.disconnect();
    };
  }, [releaseSession]);

  return {
    ...snapshot,
    start,
    stop,
    interrupt,
    simulateTurn,
    canSimulateTurn,
  };
}
