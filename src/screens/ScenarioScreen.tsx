import React from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';

import {SCENARIOS} from '../data/scenarios';
import {PROVIDERS} from '../providers/catalog';
import type {ProviderId, Scenario} from '../types/domain';
import {colors} from '../ui/theme';

interface ScenarioScreenProps {
  providerId: ProviderId;
  preferencesReady?: boolean;
  onChangeProvider: (providerId: ProviderId) => void;
  onOpenSettings: () => void;
  onSelectScenario: (scenario: Scenario) => void;
}

export function ScenarioScreen({
  providerId,
  preferencesReady = true,
  onChangeProvider,
  onOpenSettings,
  onSelectScenario,
}: ScenarioScreenProps) {
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.brand}>Tolk</Text>
          <Text style={styles.tagline}>Speak freely. Stay in the flow.</Text>
        </View>
        <Pressable onPress={onOpenSettings} style={styles.settingsButton}>
          <Text style={styles.settingsText}>API settings</Text>
        </Pressable>
      </View>

      <View style={styles.hero}>
        <Text style={styles.eyebrow}>REALTIME ENGLISH</Text>
        <Text style={styles.heroTitle}>Who do you want to talk with today?</Text>
        <Text style={styles.heroBody}>
          Choose a scene, start speaking, and interrupt naturally whenever you want.
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Conversation scene</Text>
      {SCENARIOS.map(scenario => (
        <Pressable
          key={scenario.id}
          onPress={() => onSelectScenario(scenario)}
          style={({pressed}) => [styles.scenarioCard, pressed && styles.pressed]}>
          <Text style={styles.emoji}>{scenario.emoji}</Text>
          <View style={styles.scenarioCopy}>
            <Text style={styles.scenarioTitle}>{scenario.title}</Text>
            <Text style={styles.scenarioSubtitle}>{scenario.subtitle}</Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </Pressable>
      ))}

      <Text style={[styles.sectionTitle, styles.providerTitle]}>Voice provider</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.providerRow}>
          {PROVIDERS.map(provider => {
            const selected = provider.id === providerId;
            return (
              <Pressable
                key={provider.id}
                onPress={() => onChangeProvider(provider.id)}
                style={[styles.providerChip, selected && styles.providerChipSelected]}>
                <Text style={[styles.providerChipText, selected && styles.providerChipTextSelected]}>
                  {provider.name}
                </Text>
                {provider.status === 'planned' ? (
                  <Text style={styles.planned}>PLANNED</Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <Text style={styles.billingNote}>
        Bring your own API key. Your provider bills you directly; Tolk never includes a shared key.
      </Text>
      {preferencesReady ? null : (
        <Text style={styles.billingNote}>Restoring saved preferences…</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {padding: 22, paddingBottom: 40},
  headerRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  brand: {color: colors.ink, fontSize: 34, fontWeight: '800', letterSpacing: -1.2},
  tagline: {color: colors.muted, fontSize: 13, marginTop: 2},
  settingsButton: {backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 18, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10},
  settingsText: {color: colors.primary, fontSize: 13, fontWeight: '700'},
  hero: {backgroundColor: colors.primary, borderRadius: 28, marginTop: 28, padding: 24},
  eyebrow: {color: colors.accent, fontSize: 12, fontWeight: '800', letterSpacing: 1.6},
  heroTitle: {color: colors.white, fontSize: 29, fontWeight: '800', letterSpacing: -0.8, lineHeight: 35, marginTop: 12},
  heroBody: {color: '#DDEBE7', fontSize: 15, lineHeight: 22, marginTop: 12},
  sectionTitle: {color: colors.ink, fontSize: 17, fontWeight: '800', marginBottom: 12, marginTop: 28},
  scenarioCard: {alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 22, borderWidth: 1, flexDirection: 'row', marginBottom: 12, padding: 18},
  pressed: {opacity: 0.75, transform: [{scale: 0.99}]},
  emoji: {fontSize: 29, marginRight: 15},
  scenarioCopy: {flex: 1},
  scenarioTitle: {color: colors.ink, fontSize: 17, fontWeight: '700'},
  scenarioSubtitle: {color: colors.muted, fontSize: 13, marginTop: 4},
  arrow: {color: colors.primary, fontSize: 30, fontWeight: '300'},
  providerTitle: {marginTop: 22},
  providerRow: {flexDirection: 'row', gap: 9},
  providerChip: {backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 18, borderWidth: 1, minWidth: 136, paddingHorizontal: 15, paddingVertical: 13},
  providerChipSelected: {backgroundColor: colors.primarySoft, borderColor: colors.primary},
  providerChipText: {color: colors.muted, fontSize: 13, fontWeight: '700'},
  providerChipTextSelected: {color: colors.primary},
  planned: {color: colors.muted, fontSize: 9, fontWeight: '800', marginTop: 4},
  billingNote: {color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 18},
});
