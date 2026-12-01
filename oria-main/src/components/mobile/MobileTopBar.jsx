import React, { useState, useEffect } from 'react';
import MobileMenuDrawer from './MobileMenuDrawer';
import { useLanguage } from '../../context/LanguageContext';
import { API_URL } from '../../config/api';

// Crisp minimalist category icons matching the luxury mobile mockup
function CategoryMiniIcon({ cat, isActive }) {
  const stroke = isActive ? '#FFFFFF' : '#9B762C';
  const name = `${cat?.nom_ar || ''} ${cat?.nom_fr || ''} ${cat?.nom || ''} ${cat?.id || ''}`.toLowerCase();

  if (name.includes('خواتم') || name.includes('خاتم') || name.includes('bague') || name.includes('ring')) {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="14" r="6.5" />
        <path d="M9 7.5L12 4l3 3.5-3 2-3-2z" />
      </svg>
    );
  }
  if (name.includes('أساور') || name.includes('اساور') || name.includes('سوار') || name.includes('براسلي') || name.includes('bracelet')) {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="7.5" />
        <circle cx="12" cy="4.5" r="1.3" fill={stroke} />
        <circle cx="19.5" cy="12" r="1.1" fill={stroke} />
        <circle cx="4.5" cy="12" r="1.1" fill={stroke} />
      </svg>
    );
  }
  if (name.includes('سلاسل') || name.includes('سلسلة') || name.includes('قلاد') || name.includes('collier') || name.includes('necklace')) {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
      </svg>
    );
  }
  if (name.includes('أقراط') || name.includes('حلق') || name.includes('خراص') || name.includes('boucle') || name.includes('earring')) {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="9" cy="14" r="4" />
        <circle cx="16" cy="14" r="4" />
        <path d="M9 10V6a1.5 1.5 0 0 1 3 0" />
        <path d="M16 10V6a1.5 1.5 0 0 0-3 0" />
      </svg>
    );
  }
  if (name.includes('طقم') || name.includes('بارور') || name.includes('parure') || name.includes('set')) {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 3h12l4 6-10 12L2 9l4-6z" />
        <path d="M2 9h20" />
        <path d="M12 21L8 9l4-6 4 6-4 12z" />
      </svg>
    );
  }
  if (name.includes('ألماس') || name.includes('الماس') || name.includes('diamant') || name.includes('stone')) {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polygon points="12 2 19 9 12 22 5 9 12 2" />
        <line x1="5" y1="9" x2="19" y2="9" />
      </svg>
    );
  }
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}

export default function MobileTopBar({
  selectedCity,
  onOpenCityPicker,
  searchQuery,
  onSearchChange,
  onClearSearch,
  onOpenFilterSheet,
  activeFiltersCount = 0,
  onOpenCart,
  cartCount = 0,
  onOpenChat,
  onOpenAI,
  onOpenSell,
  onOpenGoldModal,
  onOpenMobileApp,
  saleUniverse,
  onSelectUniverse,
  selectedCategory,
  onSelectCategory,
  dealsOnly,
  onToggleDeals,
  categories = [],
  theme = 'light',
  onToggleTheme,
  user,
  onOpenAuth,
  onOpenChangePassword,
  onLogout,
  onNavigate
}) {
  const { lang } = useLanguage();
  const isAr = lang === 'ar';
  const isAuthenticated = Boolean(user && user.id);

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [goldRate, setGoldRate] = useState({ loading: true, price18k: null, change: null });

  // Sticky header scroll detection
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Fetch live gold rates for drawer
  useEffect(() => {
    const fetchGoldPrice = () => {
      fetch(`${API_URL}/gold-rates`)
        .then(res => res.json())
        .then(data => {
          if (data && data.success) {
            const latestEntry = [...(data.history || [])].sort((a, b) =>
              (Date.parse(String(a.date || '').replace(' ', 'T')) || 0) - (Date.parse(String(b.date || '').replace(' ', 'T')) || 0)
            ).at(-1);
            setGoldRate({ loading: false, price18k: data.currentPrice18k ?? null, change: latestEntry?.change || null });
          }
        })
        .catch(() => setGoldRate(previous => ({ ...previous, loading: false })));
    };
    fetchGoldPrice();
    const interval = setInterval(fetchGoldPrice, 30000);
    return () => clearInterval(interval);
  }, []);

  const fallbackCategories = [
    { id: 'cat_rings', nom_ar: 'خواتم', nom_fr: 'Bagues' },
    { id: 'cat_y2od2qll9', nom_ar: 'أساور', nom_fr: 'Bracelets' },
    { id: 'cat_q0euze9d3', nom_ar: 'سلاسل', nom_fr: 'Colliers' },
    { id: 'cat_sets', nom_ar: 'طقم', nom_fr: 'Parures' },
    { id: 'cat_a4y7fuan7', nom_ar: 'أقراط', nom_fr: 'Boucles' },
    { id: 'cat_i754ll1yi', nom_ar: 'بلدي', nom_fr: 'Beldi' }
  ];

  const displayCategories = categories && categories.length > 0 ? categories : fallbackCategories;
  const isAllActive = !selectedCategory && !dealsOnly && saleUniverse === 'ALL';

  const getShortCatLabel = (cat) => {
    if (isAr) {
      const raw = (cat.nom_ar || cat.nom || '').trim();
      if (raw.includes('خواتم') || raw.includes('خاتم')) return 'خواتم';
      if (raw.includes('أساور') || raw.includes('اساور') || raw.includes('براسلي')) return 'أساور';
      if (raw.includes('سلاسل') || raw.includes('سلسلة') || raw.includes('قلاد')) return 'سلاسل';
      if (raw.includes('أطقم') || raw.includes('طقم')) return 'طقم';
      if (raw.includes('أقراط') || raw.includes('حلق')) return 'أقراط';
      return raw.split(' ').slice(0, 2).join(' ');
    }
    const rawFr = (cat.nom_fr || cat.nom || '').trim();
    return rawFr.split('&')[0].trim();
  };

  return (
    <>
      <header className={`mobile-souq-header ${isScrolled ? 'is-scrolled' : ''}`} dir={isAr ? 'rtl' : 'ltr'}>
        {/* 1. Top Brand Bar: Chat (Start) | Diamond Logo + Brand Title (Center) | Bell/Menu (End) */}
        <div className="mobile-souq-top-row">
          {/* Start Button (Right in RTL): Messages / Chat (active only when logged in) */}
          <button
            type="button"
            className={`mobile-souq-icon-btn ${!isAuthenticated ? 'is-auth-locked' : ''}`}
            disabled={!isAuthenticated}
            aria-disabled={!isAuthenticated}
            onClick={() => {
              if (!isAuthenticated) return;
              onOpenChat && onOpenChat();
            }}
            aria-label={isAr ? 'المراسلة' : 'Messages'}
            title={!isAuthenticated ? (isAr ? 'سجّل الدخول لتفعيل المراسلة' : 'Connectez-vous pour accéder aux messages') : (isAr ? 'المراسلة' : 'Messages')}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
              <circle cx="8.5" cy="12" r="0.8" fill="currentColor" />
              <circle cx="12" cy="12" r="0.8" fill="currentColor" />
              <circle cx="15.5" cy="12" r="0.8" fill="currentColor" />
            </svg>
          </button>

          {/* Center Stacked Gold Diamond & Title */}
          <div
            className="mobile-souq-brand"
            onClick={() => {
              if (onNavigate) onNavigate('marketplace');
              onSelectUniverse('ALL');
              onSelectCategory('');
              if (dealsOnly) onToggleDeals();
              if (searchQuery) onClearSearch();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            role="button"
            tabIndex={0}
          >
            <svg
              className="mobile-souq-diamond"
              width="28"
              height="24"
              viewBox="0 0 36 30"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="souqDiamondGold" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#F5DC8B" />
                  <stop offset="48%" stopColor="#D3A441" />
                  <stop offset="100%" stopColor="#9C711C" />
                </linearGradient>
              </defs>
              {/* Sparkle rays */}
              <path d="M18 1v3M9 3l1.5 2M27 3l-1.5 2" stroke="#D4A645" strokeWidth="1.4" strokeLinecap="round" />
              {/* Faceted Diamond */}
              <polygon points="10,7 26,7 31,13 18,28 5,13" fill="url(#souqDiamondGold)" stroke="#A77B22" strokeWidth="0.9" />
              <polygon points="10,7 26,7 22,13 14,13" fill="#FFF2C2" opacity="0.65" />
              <polygon points="14,13 22,13 18,28" fill="#B98B2B" opacity="0.55" />
              <line x1="5" y1="13" x2="31" y2="13" stroke="#FFF6D8" strokeWidth="0.9" opacity="0.8" />
            </svg>
            <span className="mobile-souq-brand-name">
              {isAr ? 'سوق الصاغة' : 'HRSDGDG'}
            </span>
          </div>

          {/* End Button (Left in RTL): Notifications & Menu Drawer */}
          <button
            type="button"
            className="mobile-souq-icon-btn"
            onClick={() => setIsMenuOpen(true)}
            aria-expanded={isMenuOpen}
            aria-label={isAr ? 'القائمة والإشعارات' : 'Menu et notifications'}
            title={isAr ? 'القائمة والإشعارات' : 'Menu et notifications'}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            <span className="mobile-souq-bell-dot" aria-hidden="true" />
          </button>
        </div>

        {/* 2. Sleek Rounded Pill Search Bar */}
        <div className="mobile-souq-search-wrap">
          <div className="mobile-souq-search-pill">
            <span className="mobile-souq-search-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="7.5" />
                <line x1="20.5" y1="20.5" x2="16.4" y2="16.4" />
              </svg>
            </span>

            <label className="sr-only" htmlFor="mobile-marketplace-search">
              {isAr ? 'البحث في المجوهرات' : 'Rechercher dans le catalogue'}
            </label>
            <input
              type="text"
              id="mobile-marketplace-search"
              className="mobile-souq-search-input"
              placeholder={isAr ? 'ابحث عن قطعة، عيار، وزن، مدينة...' : 'Rechercher un bijou, carat, poids, ville...'}
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />

            {searchQuery ? (
              <button
                type="button"
                className="mobile-souq-search-clear"
                onClick={onClearSearch}
                aria-label={isAr ? 'مسح البحث' : 'Effacer'}
              >
                ✕
              </button>
            ) : (
              <button
                type="button"
                className={`mobile-souq-filter-inline ${activeFiltersCount > 0 ? 'has-filters' : ''}`}
                onClick={onOpenFilterSheet}
                aria-label={isAr ? 'تصفية النتائج' : 'Filtrer'}
                title={isAr ? 'تصفية النتائج' : 'Filtrer'}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="4" y1="6" x2="20" y2="6" />
                  <circle cx="9" cy="6" r="2" fill="currentColor" />
                  <line x1="4" y1="12" x2="20" y2="12" />
                  <circle cx="15" cy="12" r="2" fill="currentColor" />
                  <line x1="4" y1="18" x2="20" y2="18" />
                  <circle cx="10" cy="18" r="2" fill="currentColor" />
                </svg>
                {activeFiltersCount > 0 && (
                  <span className="mobile-souq-filter-badge">{activeFiltersCount}</span>
                )}
              </button>
            )}
          </div>
        </div>

        {/* 3. Horizontal Category Pills Strip */}
        <div className="mobile-souq-cats-strip" role="tablist" aria-label={isAr ? 'الفئات' : 'Catégories'}>
          <button
            type="button"
            role="tab"
            aria-selected={isAllActive}
            className={`mobile-souq-cat-pill ${isAllActive ? 'active' : ''}`}
            onClick={() => {
              if (onNavigate) onNavigate('marketplace');
              onSelectCategory('');
              onSelectUniverse('ALL');
              if (dealsOnly) onToggleDeals();
            }}
          >
            <span>{isAr ? 'الكل' : 'Tout'}</span>
          </button>

          {displayCategories.map((cat) => {
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`mobile-souq-cat-pill ${isActive ? 'active' : ''}`}
                onClick={() => {
                  if (onNavigate) onNavigate('marketplace');
                  onSelectCategory(isActive ? '' : cat.id);
                }}
              >
                <CategoryMiniIcon cat={cat} isActive={isActive} />
                <span>{getShortCatLabel(cat)}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Slide-out Navigation & Settings Drawer */}
      <MobileMenuDrawer
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        onOpenMobileApp={onOpenMobileApp}
        saleUniverse={saleUniverse}
        onSelectUniverse={onSelectUniverse}
        selectedCategory={selectedCategory}
        onSelectCategory={onSelectCategory}
        dealsOnly={dealsOnly}
        onToggleDeals={onToggleDeals}
        categories={categories}
        selectedCity={selectedCity}
        onOpenCityPicker={onOpenCityPicker}
        onOpenCart={onOpenCart}
        cartCount={cartCount}
        onOpenChat={onOpenChat}
        onOpenAI={onOpenAI}
        onOpenSell={onOpenSell}
        onOpenGoldModal={onOpenGoldModal}
        goldRate={goldRate}
        theme={theme}
        onToggleTheme={onToggleTheme}
        user={user}
        onOpenAuth={onOpenAuth}
        onOpenChangePassword={onOpenChangePassword}
        onLogout={onLogout}
        onNavigate={onNavigate}
      />
    </>
  );
}
