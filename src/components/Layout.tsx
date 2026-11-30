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
  } = useVoiceEngine();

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
      {/* Left rail on desktop -> Bottom bar on mobile */}
      <aside className="nav-rail" aria-label="Main navigation">
        <div className="brand-block">
          <div className="brand-tamil">
            <span className="brand-mark" aria-hidden="true">
              க
            </span>
            <span>கணக்கு</span>
          </div>
          <div className="brand-sub">Kanakku · குரல் கடன் குறிப்பேடு</div>
        </div>

        <nav className="nav-list">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <TodayIcon />
            <span className="nav-labels">
              <span className="nav-label-ta">இன்று</span>
              <span className="nav-label-en">Today</span>
            </span>
          </NavLink>

          <NavLink
            to="/inbox"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <InboxIcon />
            <span className="nav-labels">
              <span className="nav-label-ta">குரல் பெட்டி</span>
              <span className="nav-label-en">Voice inbox</span>
            </span>
            {inboxCount > 0 && <span className="nav-badge">{inboxCount}</span>}
          </NavLink>

          <NavLink
            to="/kadan"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <UsersIcon />
            <span className="nav-labels">
              <span className="nav-label-ta">கடன்</span>
              <span className="nav-label-en">Kadan</span>
            </span>
          </NavLink>

          <NavLink
            to="/reminders"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <BellIcon />
            <span className="nav-labels">
              <span className="nav-label-ta">நினைவூட்டல்</span>
              <span className="nav-label-en">Reminders</span>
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
              <span className="nav-label-ta">அமைப்புகள்</span>
              <span className="nav-label-en">Settings</span>
            </span>
          </NavLink>
        </nav>

        <div className="rail-footer">
          100% ஆஃப்லைன் · On-device IndexedDB & Whisper
        </div>
      </aside>

      <div className="main-area">
        {/* Persistent Top Header with Model Status Chip + One-Tap Download */}
        <header className="top-header">
          <div className="header-shop">
            <span className="header-shop-title">{settings.shopName}</span>
            <span className="header-shop-sub">
              கோயம்புத்தூர் மளிகை · Coimbatore Provision Store
            </span>
          </div>

          <div className="header-actions">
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

      {/* Global voice confirmation, post-save WhatsApp receipt, and demo sample drawer */}
      <ConfirmationModal />
      <OutcomeReceiptModal />
      <SamplePhrasesDrawer />
    </div>
  );
};
