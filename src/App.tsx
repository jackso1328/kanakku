import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { VoiceEngineProvider } from './context/VoiceEngineContext';
import { Layout } from './components/Layout';
import { TodayPage } from './pages/TodayPage';
import { VoiceInboxPage } from './pages/VoiceInboxPage';
import { KadanPage } from './pages/KadanPage';
import { RemindersPage } from './pages/RemindersPage';
import { SettingsPage } from './pages/SettingsPage';

export const App: React.FC = () => {
  return (
    <VoiceEngineProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<TodayPage />} />
            <Route path="inbox" element={<VoiceInboxPage />} />
            <Route path="kadan" element={<KadanPage />} />
            <Route path="reminders" element={<RemindersPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </HashRouter>
    </VoiceEngineProvider>
  );
};

export default App;
