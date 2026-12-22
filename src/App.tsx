import { StatusBar } from 'expo-status-bar';
import { DesignSystemScreen } from './screens/DesignSystemScreen';

export default function App() {
  return (
    <>
      <DesignSystemScreen />
      <StatusBar style="dark" />
    </>
  );
}
