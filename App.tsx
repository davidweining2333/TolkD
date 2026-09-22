import React, {useCallback, useEffect, useState} from 'react';
import {SafeAreaView, StatusBar, StyleSheet} from 'react-native';

import {resolveRealtimeProvider} from './src/realtime/providerFactory';
import type {RealtimeProvider} from './src/realtime/contracts';
import {MockRealtimeProvider} from './src/realtime/mockRealtimeProvider';
import {LiveConversationScreen} from './src/screens/LiveConversationScreen';
import {ScenarioScreen} from './src/screens/ScenarioScreen';
import {SettingsScreen} from './src/screens/SettingsScreen';
import {KeychainCredentialRepository} from './src/security/credentialRepository';
import {preferencesRepository} from './src/storage/preferencesRepository';
import type {ProviderId, Scenario} from './src/types/domain';
import {colors} from './src/ui/theme';

type Screen = 'scenarios' | 'settings' | 'live';

const credentialRepository = new KeychainCredentialRepository();

export default function App() {
  const [screen, setScreen] = useState<Screen>('scenarios');
  const [providerId, setProviderId] = useState<ProviderId>('openai');
  const [useMockTransport, setUseMockTransport] = useState(true);
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [realtimeProvider, setRealtimeProvider] = useState<RealtimeProvider>(
    () => new MockRealtimeProvider(),
  );
  const [transportBanner, setTransportBanner] = useState(
    'Development transport: mock realtime session until the Android PCM audio shell is ready.',
  );
  const [preferencesReady, setPreferencesReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const preferences = await preferencesRepository.load();
      if (cancelled) {
        return;
      }
      setProviderId(preferences.providerId);
      setUseMockTransport(preferences.useMockTransport);
      setPreferencesReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const changeProvider = useCallback((nextProviderId: ProviderId) => {
    setProviderId(nextProviderId);
    void preferencesRepository.save({providerId: nextProviderId});
  }, []);

  const openConversation = useCallback(
    async (selectedScenario: Scenario) => {
      const resolved = await resolveRealtimeProvider({
        providerId,
        credentials: credentialRepository,
        useMockTransport,
      });
      setRealtimeProvider(resolved.provider);
      setTransportBanner(resolved.banner);
      setScenario(selectedScenario);
      setScreen('live');
    },
    [providerId, useMockTransport],
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar backgroundColor={colors.background} barStyle="dark-content" />

      {screen === 'settings' ? (
        <SettingsScreen
          credentialRepository={credentialRepository}
          onBack={() => setScreen('scenarios')}
          onChangeProvider={changeProvider}
          providerId={providerId}
        />
      ) : null}

      {screen === 'scenarios' ? (
        <ScenarioScreen
          onChangeProvider={changeProvider}
          onOpenSettings={() => setScreen('settings')}
          onSelectScenario={scenarioItem => {
            void openConversation(scenarioItem);
          }}
          preferencesReady={preferencesReady}
          providerId={providerId}
        />
      ) : null}

      {screen === 'live' && scenario ? (
        <LiveConversationScreen
          onBack={() => setScreen('scenarios')}
          provider={realtimeProvider}
          providerId={providerId}
          scenario={scenario}
          transportBanner={transportBanner}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: colors.background,
    flex: 1,
  },
});
