import React from 'react';
import { AudioProvider } from './src/context/AudioContext';
import HomeScreen from './src/screens/HomeScreen';

export default function App() {
  return (
    <AudioProvider>
      <HomeScreen />
    </AudioProvider>
  );
}
