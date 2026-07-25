import React from 'react';
import ReactDOM from 'react-dom/client';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import App from './App';
import './index.css';

async function bootstrapNative(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#F3EFFB' });
    await SplashScreen.hide();
  } catch {
    // Some platforms/edge-to-edge configurations don't support every
    // StatusBar call — never let native chrome setup block the app.
  }
}

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Root element (#root) not found — check index.html.');

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// The CSS-only boot splash (see index.html) has been showing since before
// any JS parsed; hide it once React has actually mounted and painted.
requestAnimationFrame(() => {
  document.getElementById('boot-splash')?.classList.add('boot-splash-hidden');
});

void bootstrapNative();
