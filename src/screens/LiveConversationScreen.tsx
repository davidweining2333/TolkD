import React from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';

import {getProvider} from '../providers/catalog';
import type {RealtimeProvider} from '../realtime/contracts';
import {useRealtimeConversation} from '../hooks/useRealtimeConversation';
import type {ProviderId, Scenario} from '../types/domain';
import {colors} from '../ui/theme';

interface LiveConversationScreenProps {
  provider: RealtimeProvider;
  providerId: ProviderId;
  scenario: Scenario;
  transportBanner?: string;
  onBack: () => void;
}

const STATUS_COPY = {
  idle: 'Ready to talk',
  connecting: 'Connecting…',
  listening: 'Listening',
  thinking: 'Thinking…',
  speaking: 'Tolk is speaking',
  disconnecting: 'Ending session…',
  error: 'Connection error',
} as const;

export function LiveConversationScreen({
  provider,
  providerId,
  scenario,
  transportBanner,
  onBack,
}: LiveConversationScreenProps) {
  const {status, transcripts, errorMessage, start, stop, interrupt, simulateTurn, canSimulateTurn} =
    useRealtimeConversation(provider, providerId, scenario);
  const active = status !== 'idle' && status !== 'error';
  const providerDefinition = getProvider(providerId);

  const leave = async () => {
    if (active) {
      await stop();
    }
    onBack();
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => void leave()} style={styles.backButton}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <View style={styles.headerCopy}>
          <Text style={styles.sceneName}>{scenario.title}</Text>
          <Text style={styles.providerName}>{providerDefinition.name}</Text>
        </View>
        <View style={styles.liveBadge}>
          <View style={[styles.dot, active && styles.dotActive]} />
          <Text style={styles.liveText}>{active ? 'LIVE' : 'READY'}</Text>
        </View>
      </View>

      <View style={styles.stage}>
        <View style={[styles.orb, active && styles.orbActive]}>
          <View style={styles.orbInner}>
            <Text style={styles.orbEmoji}>{scenario.emoji}</Text>
          </View>
        </View>
        <Text style={styles.status}>{STATUS_COPY[status]}</Text>
        <Text style={styles.hint}>
          {status === 'speaking'
            ? 'Speak at any time to interrupt the reply.'
            : active
              ? 'Talk naturally. Silence ends your turn automatically.'
              : 'Start a continuous, hands-free conversation.'}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.transcriptContent} style={styles.transcript}>
        {transcripts.length === 0 ? (
          <Text style={styles.emptyTranscript}>Live transcripts will appear here.</Text>
        ) : (
          transcripts.map(entry => (
            <View
              key={entry.id}
              style={[
                styles.bubble,
                entry.speaker === 'user' ? styles.userBubble : styles.assistantBubble,
              ]}>
              <Text style={styles.speakerLabel}>
                {entry.speaker === 'user' ? 'YOU' : 'TOLK'}
              </Text>
              <Text style={styles.transcriptText}>{entry.text}</Text>
            </View>
          ))
        )}
        {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
      </ScrollView>

      <View style={styles.developmentBanner}>
        <Text style={styles.developmentText}>
          {transportBanner ??
            'Development transport: UI state is mocked until the Android PCM audio shell is generated.'}
        </Text>
      </View>

      <View style={styles.controls}>
        {canSimulateTurn && status === 'listening' ? (
          <Pressable
            onPress={() => void simulateTurn()}
            style={({pressed}) => [styles.simulateButton, pressed && styles.pressed]}>
            <Text style={styles.simulateText}>Simulate speaking turn</Text>
          </Pressable>
        ) : null}
        {status === 'speaking' ? (
          <Pressable onPress={() => void interrupt()} style={styles.interruptButton}>
            <Text style={styles.interruptText}>Interrupt</Text>
          </Pressable>
        ) : null}
        <Pressable
          disabled={status === 'connecting' || status === 'disconnecting'}
          onPress={() => void (active ? stop() : start())}
          style={({pressed}) => [
            styles.mainButton,
            active && styles.stopButton,
            pressed && styles.pressed,
          ]}>
          <Text style={styles.mainButtonIcon}>{active ? '■' : '●'}</Text>
          <Text style={styles.mainButtonText}>{active ? 'End conversation' : 'Start talking'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {backgroundColor: colors.background, flex: 1},
  header: {alignItems: 'center', flexDirection: 'row', paddingHorizontal: 18, paddingVertical: 15},
  backButton: {alignItems: 'center', backgroundColor: colors.surface, borderRadius: 18, height: 38, justifyContent: 'center', width: 38},
  backText: {color: colors.primary, fontSize: 29, lineHeight: 31},
  headerCopy: {flex: 1, marginLeft: 12},
  sceneName: {color: colors.ink, fontSize: 16, fontWeight: '800'},
  providerName: {color: colors.muted, fontSize: 11, marginTop: 2},
  liveBadge: {alignItems: 'center', backgroundColor: colors.surface, borderRadius: 14, flexDirection: 'row', paddingHorizontal: 10, paddingVertical: 7},
  dot: {backgroundColor: colors.muted, borderRadius: 4, height: 7, marginRight: 6, width: 7},
  dotActive: {backgroundColor: '#35A66F'},
  liveText: {color: colors.muted, fontSize: 9, fontWeight: '800', letterSpacing: 0.8},
  stage: {alignItems: 'center', paddingHorizontal: 28, paddingTop: 18},
  orb: {alignItems: 'center', backgroundColor: '#E7E0D3', borderRadius: 82, height: 164, justifyContent: 'center', width: 164},
  orbActive: {backgroundColor: colors.primarySoft, borderColor: '#8DC9B7', borderWidth: 8},
  orbInner: {alignItems: 'center', backgroundColor: colors.primary, borderRadius: 62, height: 124, justifyContent: 'center', width: 124},
  orbEmoji: {fontSize: 48},
  status: {color: colors.ink, fontSize: 24, fontWeight: '800', marginTop: 18},
  hint: {color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 7, textAlign: 'center'},
  transcript: {flex: 1, marginTop: 14},
  transcriptContent: {padding: 18, paddingBottom: 24},
  emptyTranscript: {color: colors.muted, fontSize: 13, marginTop: 12, textAlign: 'center'},
  bubble: {borderRadius: 18, marginBottom: 10, maxWidth: '88%', padding: 14},
  userBubble: {alignSelf: 'flex-end', backgroundColor: colors.primarySoft},
  assistantBubble: {alignSelf: 'flex-start', backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1},
  speakerLabel: {color: colors.primary, fontSize: 9, fontWeight: '800', letterSpacing: 1},
  transcriptText: {color: colors.ink, fontSize: 15, lineHeight: 21, marginTop: 5},
  error: {color: colors.danger, fontSize: 13, textAlign: 'center'},
  developmentBanner: {backgroundColor: '#EEE9DD', marginHorizontal: 18, padding: 10},
  developmentText: {color: colors.muted, fontSize: 10, lineHeight: 14, textAlign: 'center'},
  controls: {alignItems: 'center', padding: 18},
  interruptButton: {marginBottom: 10, paddingHorizontal: 18, paddingVertical: 8},
  interruptText: {color: colors.danger, fontSize: 13, fontWeight: '800'},
  simulateButton: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  simulateText: {color: colors.primary, fontSize: 13, fontWeight: '800'},
  mainButton: {alignItems: 'center', backgroundColor: colors.primary, borderRadius: 20, flexDirection: 'row', justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 16, width: '100%'},
  stopButton: {backgroundColor: '#8D3C36'},
  mainButtonIcon: {color: colors.white, fontSize: 13, marginRight: 10},
  mainButtonText: {color: colors.white, fontSize: 16, fontWeight: '800'},
  pressed: {opacity: 0.75},
});
