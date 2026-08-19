import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {PROVIDERS, getProvider} from '../providers/catalog';
import type {CredentialRepository} from '../security/credentialRepository';
import type {CredentialSummary, ProviderId} from '../types/domain';
import {colors} from '../ui/theme';

interface SettingsScreenProps {
  providerId: ProviderId;
  credentialRepository: CredentialRepository;
  onBack: () => void;
  onChangeProvider: (providerId: ProviderId) => void;
}

const EMPTY_SUMMARY: CredentialSummary = {configured: false};

export function SettingsScreen({
  providerId,
  credentialRepository,
  onBack,
  onChangeProvider,
}: SettingsScreenProps) {
  const provider = getProvider(providerId);
  const [apiKey, setApiKey] = useState('');
  const [summary, setSummary] = useState<CredentialSummary>(EMPTY_SUMMARY);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    setBusy(true);
    setMessage(null);

    try {
      setSummary(await credentialRepository.getSummary(providerId));
    } catch {
      setMessage('Secure storage is not available on this build yet.');
    } finally {
      setBusy(false);
    }
  }, [credentialRepository, providerId]);

  useEffect(() => {
    setApiKey('');
    void loadSummary();
  }, [loadSummary]);

  const save = async () => {
    setBusy(true);
    setMessage(null);

    try {
      await credentialRepository.save(providerId, apiKey);
      setApiKey('');
      await loadSummary();
      setMessage('API key saved securely on this device.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to save the API key.');
      setBusy(false);
    }
  };

  const remove = () => {
    Alert.alert(
      'Remove API key?',
      `Tolk will delete the saved ${provider.name} credential from this device.`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            setBusy(true);
            await credentialRepository.remove(providerId);
            setSummary(EMPTY_SUMMARY);
            setMessage('API key removed.');
            setBusy(false);
          },
        },
      ],
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Pressable onPress={onBack} style={styles.backButton}>
        <Text style={styles.backText}>‹ Back</Text>
      </Pressable>

      <Text style={styles.title}>Your model, your key</Text>
      <Text style={styles.intro}>
        Tolk connects directly to the provider you select. You pay that provider directly, and Tolk never includes a shared API key.
      </Text>

      <Text style={styles.label}>Provider</Text>
      <View style={styles.providerList}>
        {PROVIDERS.map(item => {
          const selected = item.id === providerId;
          return (
            <Pressable
              key={item.id}
              onPress={() => onChangeProvider(item.id)}
              style={[styles.providerOption, selected && styles.providerOptionSelected]}>
              <View style={styles.providerCopy}>
                <Text style={[styles.providerName, selected && styles.providerNameSelected]}>
                  {item.name}
                </Text>
                <Text style={styles.modelName}>{item.realtimeModel}</Text>
              </View>
              <Text style={styles.providerState}>
                {item.status === 'ready-next' ? 'NEXT' : 'PLANNED'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.keyCard}>
        <View style={styles.keyHeader}>
          <Text style={styles.label}>API key</Text>
          {busy ? (
            <ActivityIndicator color={colors.primary} size="small" />
          ) : (
            <Text style={summary.configured ? styles.configured : styles.notConfigured}>
              {summary.configured ? summary.maskedValue : 'Not configured'}
            </Text>
          )}
        </View>

        <TextInput
          autoCapitalize="none"
          autoCorrect={false}
          onChangeText={setApiKey}
          placeholder={provider.keyPlaceholder}
          placeholderTextColor="#9A9E99"
          secureTextEntry
          style={styles.input}
          value={apiKey}
        />

        <Pressable
          disabled={busy || apiKey.trim().length === 0}
          onPress={() => void save()}
          style={({pressed}) => [
            styles.saveButton,
            (busy || apiKey.trim().length === 0) && styles.disabled,
            pressed && styles.pressed,
          ]}>
          <Text style={styles.saveText}>Save securely</Text>
        </Pressable>

        {summary.configured ? (
          <Pressable disabled={busy} onPress={remove} style={styles.removeButton}>
            <Text style={styles.removeText}>Remove saved key</Text>
          </Pressable>
        ) : null}

        {message ? <Text style={styles.message}>{message}</Text> : null}
      </View>

      <View style={styles.securityNote}>
        <Text style={styles.securityTitle}>Stored with Android Keystore</Text>
        <Text style={styles.securityBody}>
          The key is never written to AsyncStorage, transcripts, logs, analytics, or source control. A rooted or compromised device remains outside the security boundary.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {padding: 22, paddingBottom: 42},
  backButton: {alignSelf: 'flex-start', paddingVertical: 8},
  backText: {color: colors.primary, fontSize: 16, fontWeight: '700'},
  title: {color: colors.ink, fontSize: 32, fontWeight: '800', letterSpacing: -0.9, marginTop: 20},
  intro: {color: colors.muted, fontSize: 15, lineHeight: 23, marginTop: 10},
  label: {color: colors.ink, fontSize: 15, fontWeight: '800'},
  providerList: {gap: 9, marginTop: 12},
  providerOption: {alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 18, borderWidth: 1, flexDirection: 'row', padding: 15},
  providerOptionSelected: {backgroundColor: colors.primarySoft, borderColor: colors.primary},
  providerCopy: {flex: 1},
  providerName: {color: colors.ink, fontSize: 15, fontWeight: '700'},
  providerNameSelected: {color: colors.primary},
  modelName: {color: colors.muted, fontSize: 12, marginTop: 3},
  providerState: {color: colors.muted, fontSize: 9, fontWeight: '800', letterSpacing: 0.7},
  keyCard: {backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 22, borderWidth: 1, marginTop: 26, padding: 18},
  keyHeader: {alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between'},
  configured: {color: colors.primary, fontSize: 12, fontWeight: '700'},
  notConfigured: {color: colors.muted, fontSize: 12},
  input: {backgroundColor: colors.white, borderColor: colors.border, borderRadius: 14, borderWidth: 1, color: colors.ink, fontSize: 16, marginTop: 14, paddingHorizontal: 14, paddingVertical: 13},
  saveButton: {alignItems: 'center', backgroundColor: colors.primary, borderRadius: 14, marginTop: 12, padding: 14},
  saveText: {color: colors.white, fontSize: 15, fontWeight: '800'},
  removeButton: {alignItems: 'center', padding: 13},
  removeText: {color: colors.danger, fontSize: 13, fontWeight: '700'},
  disabled: {opacity: 0.4},
  pressed: {opacity: 0.75},
  message: {color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 8, textAlign: 'center'},
  securityNote: {backgroundColor: '#EEE9DD', borderRadius: 18, marginTop: 18, padding: 17},
  securityTitle: {color: colors.ink, fontSize: 14, fontWeight: '800'},
  securityBody: {color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 6},
});
