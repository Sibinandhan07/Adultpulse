import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { DesignSystemScreen } from './screens/DesignSystemScreen';
import { LoginScreen } from './screens/LoginScreen';
import { RegisterScreen } from './screens/RegisterScreen';
import { SplashScreen } from './screens/SplashScreen';
import { WelcomeScreen } from './screens/WelcomeScreen';

export default function App() {
  const [route, setRoute] = useState<
    'splash' | 'welcome' | 'login' | 'register' | 'designSystem'
  >('splash');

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
        <WelcomeScreen
          onGetStarted={() => setRoute('register')}
          onLogin={() => setRoute('login')}
          onRegister={() => setRoute('register')}
        />
        <StatusBar style="dark" />
      </>
    );
  }

  if (route === 'login') {
    return (
      <>
        <LoginScreen onBack={() => setRoute('welcome')} onRegister={() => setRoute('register')} />
        <StatusBar style="dark" />
      </>
    );
  }

  if (route === 'register') {
    return (
      <>
        <RegisterScreen onBack={() => setRoute('welcome')} onLogin={() => setRoute('login')} />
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
