import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export default function MobileBottomNav({
  activeTab, // 'home', 'explore', 'sell', 'chat', 'account'
  onChangeTab,
  onOpenSell,
  onOpenFinder,
  onOpenFilterSheet,
  onOpenChat,
  onOpenMobileApp
}) {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const isAr = lang === 'ar';
  const isAuthenticated = Boolean(user && user.id);

  return (
    <nav className="mobile-avito-bottom-nav mobile-souq-bottom-nav" dir={isAr ? 'rtl' : 'ltr'} aria-label={isAr ? 'شريط التنقل السفلي' : 'Navigation mobile'}>
      {/* 1. الرئيسية / Accueil */}
      <button
        type="button"
        className={`mobile-nav-item ${activeTab === 'home' ? 'active' : ''}`}
        onClick={() => onChangeTab('home')}
        aria-label={isAr ? 'الرئيسية' : 'Accueil'}
      >
        <span className="nav-icon-wrap">
          <svg
            width="23"
            height="23"
            viewBox="0 0 24 24"
            fill={activeTab === 'home' ? '#B98C2F' : 'none'}
            stroke={activeTab === 'home' ? '#B98C2F' : '#57606F'}
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 10.2L12 3l9 7.2V20a1.5 1.5 0 0 1-1.5 1.5H15v-6.5h-6v6.5H4.5A1.5 1.5 0 0 1 3 20v-9.8z" />
          </svg>
        </span>
        <span className="nav-text">{isAr ? 'الرئيسية' : 'Accueil'}</span>
      </button>

      {/* 2. البحث / Recherche */}
      <button
        type="button"
        className={`mobile-nav-item ${activeTab === 'explore' ? 'active' : ''}`}
        onClick={() => {
          onChangeTab('explore');
          if (onOpenFilterSheet) {
            onOpenFilterSheet();
          } else if (onOpenFinder) {
            onOpenFinder();
          }
        }}
        aria-label={isAr ? 'البحث' : 'Recherche'}
      >
        <span className="nav-icon-wrap">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke={activeTab === 'explore' ? '#B98C2F' : '#57606F'}
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="7.5" />
            <line x1="20.5" y1="20.5" x2="16.4" y2="16.4" />
          </svg>
        </span>
        <span className="nav-text">{isAr ? 'البحث' : 'Recherche'}</span>
      </button>

      {/* 3. إضافة عرض / Publier (Prominent Center Gold FAB — active only when logged in) */}
      <button
        type="button"
        className={`mobile-nav-item mobile-nav-publish-item ${!isAuthenticated ? 'is-auth-locked' : ''}`}
        disabled={!isAuthenticated}
        aria-disabled={!isAuthenticated}
        onClick={() => {
          if (!isAuthenticated) return;
          onOpenSell && onOpenSell();
        }}
        aria-label={isAr ? 'إضافة عرض' : 'Publier'}
        title={!isAuthenticated ? (isAr ? 'سجّل الدخول لتفعيل إضافة عرض' : 'Connectez-vous pour publier une offre') : (isAr ? 'إضافة عرض' : 'Publier')}
      >
        <span className={`mobile-souq-fab-circle ${!isAuthenticated ? 'is-locked' : ''}`} aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </span>
        <span className="nav-text mobile-souq-fab-label">{isAr ? 'إضافة عرض' : 'Publier'}</span>
      </button>

      {/* 4. المراسلة / Messages (active only when logged in) */}
      <button
        type="button"
        className={`mobile-nav-item ${activeTab === 'chat' && isAuthenticated ? 'active' : ''} ${!isAuthenticated ? 'is-auth-locked' : ''}`}
        disabled={!isAuthenticated}
        aria-disabled={!isAuthenticated}
        onClick={() => {
          if (!isAuthenticated) return;
          if (onOpenChat) {
            onOpenChat();
          } else {
            onChangeTab('chat');
          }
        }}
        aria-label={isAr ? 'المراسلة' : 'Messages'}
        title={!isAuthenticated ? (isAr ? 'سجّل الدخول لتفعيل المراسلة' : 'Connectez-vous pour accéder à la messagerie') : (isAr ? 'المراسلة' : 'Messages')}
      >
        <span className="nav-icon-wrap">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke={!isAuthenticated ? '#94A3B8' : (activeTab === 'chat' ? '#B98C2F' : '#57606F')}
            strokeWidth="1.85"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
            <circle cx="8.5" cy="12" r="0.8" fill={!isAuthenticated ? '#94A3B8' : (activeTab === 'chat' ? '#B98C2F' : '#57606F')} />
            <circle cx="12" cy="12" r="0.8" fill={!isAuthenticated ? '#94A3B8' : (activeTab === 'chat' ? '#B98C2F' : '#57606F')} />
            <circle cx="15.5" cy="12" r="0.8" fill={!isAuthenticated ? '#94A3B8' : (activeTab === 'chat' ? '#B98C2F' : '#57606F')} />
          </svg>
        </span>
        <span className="nav-text">{isAr ? 'المراسلة' : 'Messages'}</span>
      </button>

      {/* 5. حسابي / Compte */}
      <button
        type="button"
        className={`mobile-nav-item ${activeTab === 'account' ? 'active' : ''}`}
        onClick={() => onChangeTab('account')}
        aria-label={isAr ? 'حسابي' : 'Compte'}
      >
        <span className="nav-icon-wrap">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke={activeTab === 'account' ? '#B98C2F' : '#57606F'}
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        </span>
        <span className="nav-text">{user ? (isAr ? 'حسابي' : (user.nom?.split(' ')[0] || 'Compte')) : (isAr ? 'حسابي' : 'Compte')}</span>
      </button>
    </nav>
  );
}
