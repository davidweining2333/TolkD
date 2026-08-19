import type {
  RealtimeProvider,
  RealtimeSession,
  RealtimeSessionOptions,
  RealtimeSessionSnapshot,
  SessionListener,
} from './contracts';

class MockRealtimeSession implements RealtimeSession {
  private listeners = new Set<SessionListener>();
  private snapshot: RealtimeSessionSnapshot = {
    status: 'idle',
    transcripts: [],
  };

  constructor(private readonly options: RealtimeSessionOptions) {}

  async connect(): Promise<void> {
    this.publish({status: 'connecting', transcripts: []});
    await wait(500);
    this.publish({
      status: 'listening',
      transcripts: [
        {
          id: 'welcome',
          speaker: 'assistant',
          text: `Welcome to ${this.options.scenario.title}. Start speaking when you are ready.`,
          isFinal: true,
        },
      ],
    });
  }

  async disconnect(): Promise<void> {
    this.publish({...this.snapshot, status: 'disconnecting'});
    await wait(200);
    this.publish({...this.snapshot, status: 'idle'});
  }

  async interrupt(): Promise<void> {
    this.publish({...this.snapshot, status: 'listening'});
  }

  subscribe(listener: SessionListener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot);
    return () => this.listeners.delete(listener);
  }

  private publish(snapshot: RealtimeSessionSnapshot): void {
    this.snapshot = snapshot;
    this.listeners.forEach(listener => listener(snapshot));
  }
}

export class MockRealtimeProvider implements RealtimeProvider {
  async createSession(options: RealtimeSessionOptions): Promise<RealtimeSession> {
    return new MockRealtimeSession(options);
  }
}

function wait(milliseconds: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, milliseconds));
}
