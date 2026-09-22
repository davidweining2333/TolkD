import type {
  RealtimeProvider,
  RealtimeSession,
  RealtimeSessionOptions,
  RealtimeSessionSnapshot,
  SessionListener,
} from './contracts';

export interface DevRealtimeSession extends RealtimeSession {
  simulateUserTurn(userText?: string): Promise<void>;
}

const FALLBACK_REPLIES: readonly string[] = [
  "That makes sense. How did that situation feel for you?",
  'Interesting. Could you give me one concrete example?',
  'Thanks for sharing. What would you try next time?',
  'I hear you. Would you like to keep going on this topic?',
];

let transcriptSequence = 0;

function nextId(prefix: string): string {
  transcriptSequence += 1;
  return `${prefix}-${transcriptSequence}`;
}

function wait(milliseconds: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, milliseconds));
}

class MockRealtimeSession implements DevRealtimeSession {
  private listeners = new Set<SessionListener>();
  private snapshot: RealtimeSessionSnapshot = {
    status: 'idle',
    transcripts: [],
  };
  private speaking = false;
  private turnIndex = 0;
  private generation = 0;

  constructor(private readonly options: RealtimeSessionOptions) {}

  async connect(): Promise<void> {
    this.publish({status: 'connecting', transcripts: []});
    await wait(400);

    const welcomeText = `Welcome to ${this.options.scenario.title}. Start speaking when you are ready.`;
    this.publish({
      status: 'listening',
      transcripts: [
        {
          id: nextId('assistant-welcome'),
          speaker: 'assistant',
          text: welcomeText,
          isFinal: true,
        },
      ],
    });
  }

  async disconnect(): Promise<void> {
    this.speaking = false;
    this.generation += 1;
    this.publish({...this.snapshot, status: 'disconnecting'});
    await wait(180);
    this.publish({...this.snapshot, status: 'idle'});
  }

  async interrupt(): Promise<void> {
    this.speaking = false;
    this.generation += 1;
    this.publish({
      ...this.snapshot,
      status: 'listening',
      transcripts: this.snapshot.transcripts.map(entry =>
        entry.speaker === 'assistant' ? {...entry, isFinal: true} : entry,
      ),
    });
  }

  async simulateUserTurn(userText?: string): Promise<void> {
    if (this.snapshot.status === 'idle' || this.snapshot.status === 'error') {
      return;
    }

    const generation = this.generation;
    const userId = nextId('user');
    const userCopy =
      userText ??
      pickUserLine(this.options.scenario.id, this.turnIndex);

    this.publish({
      ...this.snapshot,
      status: 'thinking',
      transcripts: [
        ...this.snapshot.transcripts,
        {
          id: userId,
          speaker: 'user',
          text: userCopy,
          isFinal: true,
        },
      ],
    });

    await wait(350);
    if (generation !== this.generation) {
      return;
    }

    const reply = FALLBACK_REPLIES[this.turnIndex % FALLBACK_REPLIES.length];
    this.turnIndex += 1;
    this.speaking = true;
    const assistantId = nextId('assistant');

    this.publish({
      ...this.snapshot,
      status: 'speaking',
      transcripts: [
        ...this.snapshot.transcripts,
        {
          id: assistantId,
          speaker: 'assistant',
          text: '',
          isFinal: false,
        },
      ],
    });

    const tokens = reply.split(' ');
    for (let index = 0; index < tokens.length; index += 1) {
      if (!this.speaking || generation !== this.generation) {
        return;
      }

      const chunk = `${index === 0 ? '' : ' '}${tokens[index]}`;
      this.publish({
        ...this.snapshot,
        status: 'speaking',
        transcripts: this.snapshot.transcripts.map(entry =>
          entry.id === assistantId
            ? {...entry, text: `${entry.text}${chunk}`, isFinal: false}
            : entry,
        ),
      });
      await wait(70);
    }

    if (!this.speaking || generation !== this.generation) {
      return;
    }

    this.speaking = false;
    this.publish({
      ...this.snapshot,
      status: 'listening',
      transcripts: this.snapshot.transcripts.map(entry =>
        entry.id === assistantId ? {...entry, isFinal: true} : entry,
      ),
    });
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

function pickUserLine(scenarioId: string, turnIndex: number): string {
  const lines: Record<string, readonly string[]> = {
    'free-talk': [
      'I had a pretty busy day at work, but I managed to go for a short walk.',
      'I am trying to speak English more often, even when I am alone.',
      'Sometimes I get nervous in meetings when I have to present.',
    ],
    business: [
      'In our last sprint we delayed the launch because of a dependency risk.',
      'I would like to propose a smaller pilot before we commit the full budget.',
      'How would you align stakeholders when timeline and scope conflict?',
    ],
    'tech-interview': [
      'I would start by clarifying the input size and performance constraints.',
      'For rate limiting I might use a token bucket in front of the API gateway.',
      'In my last project I optimized a query path and reduced latency by about forty percent.',
    ],
  };

  const pool = lines[scenarioId] ?? lines['free-talk'];
  return pool[turnIndex % pool.length];
}
