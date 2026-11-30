import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import { useVoiceEngine } from '../context/VoiceEngineContext';
import { getUiStrings } from '../lib/i18n';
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

  const t = getUiStrings(settings.uiLanguage);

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
      ? t.modelNotDownloaded
      : modelStatus === 'downloading'
        ? `${t.modelDownloading} ${downloadPercent}%`
        : modelStatus === 'ready'
          ? t.modelReady
          : t.modelError;

  return (
    <div className="app-shell">
      <aside className="nav-rail" aria-label="Main navigation">
        <div className="brand-block">
          <div className="brand-tamil">
            <span className="brand-mark" aria-hidden="true">
              {settings.uiLanguage === 'ta' ? 'க' : settings.uiLanguage === 'hi' ? 'क' : 'K'}
            </span>
            <span>{t.brandTitle}</span>
          </div>
          <div className="brand-sub">{t.brandSub}</div>
        </div>

        <nav className="nav-list">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <TodayIcon />
            <span className="nav-labels">
              <span className="nav-label-ta">{t.navToday}</span>
            </span>
          </NavLink>

          <NavLink
            to="/inbox"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <InboxIcon />
            <span className="nav-labels">
              <span className="nav-label-ta">{t.navInbox}</span>
            </span>
            {inboxCount > 0 && <span className="nav-badge">{inboxCount}</span>}
          </NavLink>

          <NavLink
            to="/kadan"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <UsersIcon />
            <span className="nav-labels">
              <span className="nav-label-ta">{t.navCustomers}</span>
            </span>
          </NavLink>

          <NavLink
            to="/reminders"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <BellIcon />
            <span className="nav-labels">
              <span className="nav-label-ta">{t.navReminders}</span>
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
              <span className="nav-label-ta">{t.navSettings}</span>
            </span>
          </NavLink>
        </nav>

        <div className="rail-footer">{t.railFooter}</div>
      </aside>

      <div className="main-area">
        <header className="top-header">
          <div className="header-shop">
            <span className="header-shop-title">{t.shopName}</span>
            <span className="header-shop-sub">{t.shopSub}</span>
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

      <ConfirmationModal />
      <OutcomeReceiptModal />
      <SamplePhrasesDrawer />
    </div>
  );
};
