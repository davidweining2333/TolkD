import React, {useState} from 'react';
import {SafeAreaView, StatusBar, StyleSheet} from 'react-native';

import {MockRealtimeProvider} from './src/realtime/mockRealtimeProvider';
import {LiveConversationScreen} from './src/screens/LiveConversationScreen';
import {ScenarioScreen} from './src/screens/ScenarioScreen';
import {SettingsScreen} from './src/screens/SettingsScreen';
import {KeychainCredentialRepository} from './src/security/credentialRepository';
import type {ProviderId, Scenario} from './src/types/domain';
import {colors} from './src/ui/theme';

type Screen = 'scenarios' | 'settings' | 'live';

const realtimeProvider = new MockRealtimeProvider();
const credentialRepository = new KeychainCredentialRepository();

export default function App() {
  const [screen, setScreen] = useState<Screen>('scenarios');
  const [providerId, setProviderId] = useState<ProviderId>('openai');
  const [scenario, setScenario] = useState<Scenario | null>(null);

  const openConversation = (selectedScenario: Scenario) => {
    setScenario(selectedScenario);
    setScreen('live');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar backgroundColor={colors.background} barStyle="dark-content" />

      {screen === 'settings' ? (
        <SettingsScreen
          credentialRepository={credentialRepository}
          onBack={() => setScreen('scenarios')}
          onChangeProvider={setProviderId}
          providerId={providerId}
        />
      ) : null}

      {screen === 'scenarios' ? (
        <ScenarioScreen
          onChangeProvider={setProviderId}
          onOpenSettings={() => setScreen('settings')}
          onSelectScenario={openConversation}
          providerId={providerId}
        />
      ) : null}

      {screen === 'live' && scenario ? (
        <LiveConversationScreen
          onBack={() => setScreen('scenarios')}
          provider={realtimeProvider}
          providerId={providerId}
          scenario={scenario}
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
