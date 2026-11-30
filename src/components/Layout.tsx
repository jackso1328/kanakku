import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import { useVoiceEngine } from '../context/VoiceEngineContext';
import {
  BellIcon,
  DownloadIcon,
  InboxIcon,
  SettingsIcon,
  TodayIcon,
  UsersIcon,
} from './Icons';
import {
  ConfirmationModal,
  OutcomeReceiptModal,
  SamplePhrasesDrawer,
} from './ConfirmationModal';

export const Layout: React.FC = () => {
  const {
    settings,
    modelStatus,
    downloadPercent,
    downloadModel,
    updateSettings,
  } = useVoiceEngine();

  const isTa = settings.language === 'ta';

  const inboxCount =
    useLiveQuery(
      () => db.voiceInbox.filter((i) => i.status !== 'confirmed').count(),
      [],
      0
    ) || 0;

  const dueRemindersCount =
    useLiveQuery(
      () => {
        const endToday = new Date();
        endToday.setHours(23, 59, 59, 999);
        return db.reminders
          .filter((r) => r.status === 'pending' && r.dueAt <= endToday.getTime())
          .count();
      },
      [],
      0
    ) || 0;

  const statusChipLabel =
    modelStatus === 'not_downloaded'
      ? 'Model not downloaded'
      : modelStatus === 'downloading'
        ? `Downloading ${downloadPercent}%`
        : modelStatus === 'ready'
          ? 'Ready, works offline'
          : 'Model download retry';

  return (
    <div className="app-shell">
      <aside className="nav-rail" aria-label="Main navigation">
        <div className="brand-block">
          <div className="brand-tamil">
            <span className="brand-mark" aria-hidden="true">
              {isTa ? 'க' : 'K'}
            </span>
            <span>{isTa ? 'கணக்கு' : 'Kanakku'}</span>
          </div>
          <div className="brand-sub">
            {isTa
              ? 'Kanakku · குரல் கடன் குறிப்பேடு'
              : 'Voice Credit Notebook · கணக்கு'}
          </div>
        </div>

        <nav className="nav-list">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <TodayIcon />
            <span className="nav-labels">
              <span className="nav-label-ta">{isTa ? 'இன்று' : 'Today'}</span>
              <span className="nav-label-en">{isTa ? 'Today' : 'இன்று'}</span>
            </span>
          </NavLink>

          <NavLink
            to="/inbox"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <InboxIcon />
            <span className="nav-labels">
              <span className="nav-label-ta">{isTa ? 'குரல் பெட்டி' : 'Voice inbox'}</span>
              <span className="nav-label-en">{isTa ? 'Voice inbox' : 'குரல் பெட்டி'}</span>
            </span>
            {inboxCount > 0 && <span className="nav-badge">{inboxCount}</span>}
          </NavLink>

          <NavLink
            to="/kadan"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <UsersIcon />
            <span className="nav-labels">
              <span className="nav-label-ta">{isTa ? 'கடன்' : 'Kadan'}</span>
              <span className="nav-label-en">{isTa ? 'Customers' : 'வாடிக்கையாளர்'}</span>
            </span>
          </NavLink>

          <NavLink
            to="/reminders"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <BellIcon />
            <span className="nav-labels">
              <span className="nav-label-ta">{isTa ? 'நினைவூட்டல்' : 'Reminders'}</span>
              <span className="nav-label-en">{isTa ? 'Reminders' : 'நினைவூட்டல்'}</span>
            </span>
            {dueRemindersCount > 0 && (
              <span className="nav-badge nav-badge-overdue">
                {dueRemindersCount}
              </span>
            )}
          </NavLink>

          <NavLink
            to="/settings"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <SettingsIcon />
            <span className="nav-labels">
              <span className="nav-label-ta">{isTa ? 'அமைப்புகள்' : 'Settings'}</span>
              <span className="nav-label-en">{isTa ? 'Settings' : 'அமைப்புகள்'}</span>
            </span>
          </NavLink>
        </nav>

        <div className="rail-footer">
          {isTa
            ? '100% ஆஃப்லைன் · On-device IndexedDB & Whisper'
            : '100% Offline · On-device IndexedDB & Whisper'}
        </div>
      </aside>

      <div className="main-area">
        <header className="top-header">
          <div className="header-shop">
            <span className="header-shop-title">
              {isTa ? 'முருகன் ஸ்டோர்ஸ் · Murugan Stores' : 'Murugan Stores'}
            </span>
            <span className="header-shop-sub">
              {isTa
                ? 'கோயம்புத்தூர் மளிகை · Coimbatore Provision Store'
                : 'Coimbatore Provision Store · கோயம்புத்தூர் மளிகை'}
            </span>
          </div>

          <div className="header-actions">
            {/* One-tap English / Tamil toggle */}
            <button
              type="button"
              className="btn btn-compact"
              onClick={() =>
                updateSettings({ language: isTa ? 'en' : 'ta' })
              }
              title="Switch website & voice language"
            >
              <span>{isTa ? 'EN · English' : 'தமிழ் · Tamil'}</span>
            </button>

            <div className="model-chip-group" role="status">
              <span
                className={`status-dot ${
                  modelStatus === 'ready'
                    ? 'ready'
                    : modelStatus === 'downloading'
                      ? 'downloading'
                      : ''
                }`}
              />
              <div className="model-chip-text">
                <span className="model-chip-primary">{statusChipLabel}</span>
                <span className="model-chip-sub">
                  {settings.modelId.replace('onnx-community/', '')}
                </span>
              </div>

              {(modelStatus === 'not_downloaded' || modelStatus === 'error') && (
                <button
                  type="button"
                  className="btn btn-primary btn-compact"
                  onClick={() => downloadModel()}
                >
                  <DownloadIcon size={16} />
                  <span>Download</span>
                </button>
              )}
            </div>
          </div>
        </header>

        <main>
          <Outlet />
        </main>
      </div>

      <ConfirmationModal />
      <OutcomeReceiptModal />
      <SamplePhrasesDrawer />
    </div>
  );
};
