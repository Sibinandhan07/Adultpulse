import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { DesignSystemScreen } from './screens/DesignSystemScreen';
import { SplashScreen } from './screens/SplashScreen';
import { WelcomeScreen } from './screens/WelcomeScreen';

export default function App() {
  const [route, setRoute] = useState<'splash' | 'welcome' | 'designSystem'>('splash');

  if (route === 'splash') {
    return (
      <>
        <SplashScreen onFinish={() => setRoute('welcome')} />
        <StatusBar style="light" />
      </>
    );
  }

  if (route === 'welcome') {
    return (
      <>
        <WelcomeScreen onContinue={() => setRoute('designSystem')} />
        <StatusBar style="dark" />
      </>
    );
  }

  return (
    <>
      <DesignSystemScreen />
      <StatusBar style="dark" />
    </>
  );
}
