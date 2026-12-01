import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { matchProduct, scoreProductRelevance } from '../utils/searchEngine';
import { isSameCity, getCityDisplayName } from '../utils/moroccanCities';
import MobileProductCard from '../components/mobile/MobileProductCard';
import MobileGoldBanner from '../components/mobile/MobileGoldBanner';
import ProductCard from '../components/ProductCard';
import GoldPriceCard from '../components/GoldPriceCard';
import { API_URL } from '../config/api';

// Memory cache for instantaneous tab switching and zero-latency navigation
let cachedMarketplaceProducts = null;
let cachedMarketplaceCategories = null;

const CATEGORY_ALIASES = {
  cat_rings: ['cat_rings', 'bague', 'bagues', 'alliance', 'alliances', 'solitaire', 'خاتم', 'خواتم', 'محبس'],
  cat_y2od2qll9: ['cat_y2od2qll9', 'cat_bracelets', 'bracelet', 'bracelets', 'jonc', 'gourmette', 'براسلي', 'براسليات', 'سوار', 'اساور', 'رافنتي', 'دملج'],
  cat_bracelets: ['cat_y2od2qll9', 'cat_bracelets', 'bracelet', 'bracelets', 'jonc', 'gourmette', 'براسلي', 'براسليات', 'سوار', 'اساور', 'رافنتي', 'دملج'],
  cat_q0euze9d3: ['cat_q0euze9d3', 'cat_necklaces', 'collier', 'colliers', 'chaine', 'chaines', 'سلسلة', 'سلاسل', 'سناسل', 'قلادة', 'عقد'],
  cat_necklaces: ['cat_q0euze9d3', 'cat_necklaces', 'collier', 'colliers', 'chaine', 'chaines', 'سلسلة', 'سلاسل', 'سناسل', 'قلادة', 'عقد'],
  cat_i754ll1yi: ['cat_i754ll1yi', 'cat_qfel', 'قفل بلدي', 'مقفل', 'قفل'],
  cat_a4y7fuan7: ['cat_a4y7fuan7', 'cat_earrings', 'boucle', 'boucles', 'créole', 'creole', 'حلقات', 'حلق', 'أقراط', 'خراصات', 'خرصات'],
  cat_earrings: ['cat_a4y7fuan7', 'cat_earrings', 'boucle', 'boucles', 'كولي', 'كولي رومي', 'حلقات', 'أقراط'],
  cat_1w9hmgxu5: ['cat_1w9hmgxu5', 'cat_pendants', 'pendentif', 'علاقة', 'علاقات', 'تعليقة', 'تعليقه'],
  cat_sets: ['cat_sets', 'parure', 'parures', 'طقم', 'أطقم', 'بارور'],
  cat_watches: ['cat_watches', 'montre', 'montres', 'ساعة', 'ساعات']
};

export const matchesCategory = (product, selectedCategory) => {
  if (!selectedCategory) return true;
  if (product.category_id === selectedCategory) return true;
  const aliases = CATEGORY_ALIASES[selectedCategory] || [selectedCategory];
  if (aliases.includes(product.category_id)) return true;
  const searchableText = `${product.titre_fr || ''} ${product.titre || ''} ${product.titre_ar || ''} ${product.description_fr || ''} ${product.description || ''} ${product.description_ar || ''}`.toLowerCase();
  return aliases.some(alias => searchableText.includes(alias.toLowerCase()));
};

export default function Marketplace({ 
  onSelectProduct, 
  onOpenFinder, 
  onOpenSellModal,
  onOpenAIModal,
  onOpenComparator,
  onOpenGoldModal,
  comparedProductIds = [],
  onToggleCompare,
  initialUniverse = 'ALL',
  initialCategory = '',
  initialDealsOnly = false,
  selectedCity = '',
  onSelectCity,
  setSelectedCity,
  onOpenCityPicker,
  onOpenFilterSheet,
  onOpenChatWithSeller,
  searchQuery = '',
  setSearchQuery,
  saleUniverse = 'ALL',
  setSaleUniverse,
  selectedCategory = '',
  setSelectedCategory,
  selectedMaterial = 'ALL',
  setSelectedMaterial,
  selectedCondition = 'ALL',
  setSelectedCondition,
  selectedStyle = 'ALL',
  setSelectedStyle,
  selectedOccasion = 'ALL',
  setSelectedOccasion,
  verifiedOnly = false,
  setVerifiedOnly,
  dealsOnly = false,
  setDealsOnly,
  priceMax = 35000,
  setPriceMax,
  sortBy = 'newest',
  setSortBy,
  resetAllFilters
}) {
  const { t, isRtl, lang } = useLanguage();
  const { user, toggleFavorite } = useAuth();

  const [products, setProducts] = useState(() => cachedMarketplaceProducts || []);
  const [categories, setCategories] = useState(() => cachedMarketplaceCategories || []);
  const [loading, setLoading] = useState(() => !cachedMarketplaceProducts);
  const [mobileViewMode, setMobileViewMode] = useState('grid'); // 'grid' (2 columns luxury mobile layout) or 'list'
  const [showDesktopFilters, setShowDesktopFilters] = useState(true);
  const [gridDensity, setGridDensity] = useState('standard'); // 'standard' (spacious luxury web boutique) or 'compact'

  const isFetchingRef = useRef(false);

  const fetchData = async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    try {
      const res = await fetch(`${API_URL}/bijoux?status=Validated`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          cachedMarketplaceProducts = data;
          setProducts(data);
        }
      }

      const catRes = await fetch(`${API_URL}/categories`);
      if (catRes.ok) {
        const catData = await catRes.json();
        if (Array.isArray(catData)) {
          cachedMarketplaceCategories = catData;
          setCategories(catData);
        }
      }
      setLoading(false);
    } catch (err) {
      console.error('Error fetching marketplace data:', err);
      setLoading(false);
    } finally {
      isFetchingRef.current = false;
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchData();
      }
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  // Filter products locally using intelligent bilingual search engine
  const filteredProducts = products.filter(product => {
    // 1. Natural bilingual, dialect & synonym search
    if (searchQuery && !matchProduct(product, searchQuery)) {
      return false;
    }

    // 2. City Filter
    if (selectedCity && selectedCity !== 'Toutes les villes' && selectedCity !== 'كل المدن' && selectedCity !== 'Tout le Maroc' && selectedCity !== 'كل المغرب') {
      if (!isSameCity(product.city, selectedCity)) {
        return false;
      }
    }

    // 3. Universe
    if (saleUniverse === 'AUCTION') {
      if (product.disponibilite !== 'enchere' && product.type_vente !== 'AUCTION') {
        return false;
      }
    } else if (saleUniverse === 'FIRST_HAND') {
      const isFirst = product.type_vente === 'FIRST_HAND' || (product.type_vente === 'direct' && product.etat === 'Neuf');
      if (!isFirst) return false;
    } else if (saleUniverse === 'SECOND_HAND') {
      const isSecond = product.type_vente === 'SECOND_HAND' || (product.type_vente === 'direct' && product.etat !== 'Neuf') || product.type_vente === 'OCCASION';
      if (!isSecond) return false;
    } else if (saleUniverse !== 'ALL' && product.type_vente !== saleUniverse) {
      return false;
    }

    // 4. Category (matching ID, aliases and Moroccan terms in description)
    if (selectedCategory && !matchesCategory(product, selectedCategory)) {
      return false;
    }

    // 5. Material
    if (selectedMaterial !== 'ALL' && (product.matiere || '').toLowerCase() !== selectedMaterial.toLowerCase()) {
      return false;
    }

    // 6. Condition
    if (selectedCondition !== 'ALL' && product.etat !== selectedCondition) {
      return false;
    }

    // 7. Style
    if (selectedStyle !== 'ALL' && (product.style || '').toLowerCase() !== selectedStyle.toLowerCase()) {
      return false;
    }

    // 8. Occasion
    if (selectedOccasion !== 'ALL' && (product.occasion || '').toLowerCase() !== selectedOccasion.toLowerCase()) {
      return false;
    }

    // 9. Verified only
    if (verifiedOnly && product.authentifie !== 'Vérifié') {
      return false;
    }

    // 10. Deals only
    if (dealsOnly && (!product.ancien_prix || product.ancien_prix <= product.prix)) {
      return false;
    }

    // 11. Max price (35000 means unlimited / all budgets)
    if (priceMax < 35000 && product.prix > priceMax) {
      return false;
    }

    return true;
  });

  // Sort products (Default: du plus récent vers le plus ancien)
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === 'price_asc') return a.prix - b.prix;
    if (sortBy === 'price_desc') return b.prix - a.prix;
    if (sortBy === 'rating') return (b.note || 0) - (a.note || 0);
    if (sortBy === 'popular') {
      const diff = (b.favoris_count || 0) - (a.favoris_count || 0);
      if (diff !== 0) return diff;
    }
    if (searchQuery) {
      const relevanceDiff = scoreProductRelevance(b, searchQuery) - scoreProductRelevance(a, searchQuery);
      if (relevanceDiff !== 0) return relevanceDiff;
    }
    
    // 'newest' (default fallback: du récent au plus ancien)
    const dateA = new Date(a.date_creation || a.created_at || 0).getTime();
    const dateB = new Date(b.date_creation || b.created_at || 0).getTime();
    if (dateB !== dateA) return dateB - dateA;
    return String(b.id || '').localeCompare(String(a.id || ''), undefined, { numeric: true });
  });

  // Mobile Pagination & On-Demand Loading State (10 items initially)
  const MOBILE_PAGE_SIZE = 10;
  const [mobilePaginationMode, setMobilePaginationMode] = useState('demand'); // 'demand' (charger 10 de plus) or 'page' (pagination 1, 2, 3...)
  const [mobileCurrentPage, setMobileCurrentPage] = useState(1);
  const [mobileVisibleCount, setMobileVisibleCount] = useState(10);
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 900px)').matches
  );

  useEffect(() => {
    const media = window.matchMedia('(max-width: 900px)');
    const updateViewport = () => setIsMobileViewport(media.matches);
    updateViewport();
    media.addEventListener?.('change', updateViewport);
    return () => media.removeEventListener?.('change', updateViewport);
  }, []);

  // Total pages for mobile
  const totalMobilePages = Math.max(1, Math.ceil(sortedProducts.length / MOBILE_PAGE_SIZE));

  // Reset pagination whenever filters, category or sort order change
  useEffect(() => {
    setMobileCurrentPage(1);
    setMobileVisibleCount(10);
  }, [
    searchQuery,
    selectedCity,
    saleUniverse,
    selectedCategory,
    selectedMaterial,
    selectedCondition,
    selectedStyle,
    selectedOccasion,
    verifiedOnly,
    dealsOnly,
    priceMax,
    sortBy
  ]);

  // Mobile Products to display: strictly 10 per page in 'page' mode, or accumulated in 'demand' mode
  const mobileDisplayProducts = mobilePaginationMode === 'page'
    ? sortedProducts.slice((mobileCurrentPage - 1) * MOBILE_PAGE_SIZE, mobileCurrentPage * MOBILE_PAGE_SIZE)
    : sortedProducts.slice(0, mobileVisibleCount);


  const popularSuggestions = [
    { label: lang === 'ar' ? 'خاتم ذهب 18 قيراط نسائي' : 'Bague or 18k femme', icon: '💍' },
    { label: lang === 'ar' ? 'هدية أقل من 2000 درهم' : 'Cadeau moins de 2000 DH', icon: '🎁' },
    { label: lang === 'ar' ? 'سوار رجالي ذهب 18 قيراط' : 'Bracelet homme 18k', icon: '👔' },
    { label: lang === 'ar' ? 'خاتم فينتاج ذهب وألماس' : 'Bague vintage or & diamant', icon: '✨' },
    { label: lang === 'ar' ? 'قلادة صدف وذهب' : 'Collier nacre & or', icon: '📿' },
    { label: lang === 'ar' ? 'طقم زفاف ملكي' : 'Parure mariage royale', icon: '👑' }
  ];

  return (
    <div className="marketplace-container">
      {/* 1A. MOBILE COMPACT DARK GOLD & SILVER TICKER BANNER */}
      <div className="show-on-mobile-only">
        <MobileGoldBanner onOpenHistoryModal={(metal) => onOpenGoldModal && onOpenGoldModal(metal)} />
      </div>

      {/* 1B. DESKTOP OFFICIAL LIVE GOLD RATE BANNER */}
      <div className="gold-ribbon-placement-container hide-on-mobile" style={{ padding: '0 16px', maxWidth: '1400px', margin: '4px auto 14px', width: '100%', boxSizing: 'border-box' }}>
        <GoldPriceCard onOpenHistoryModal={(metal) => onOpenGoldModal && onOpenGoldModal(metal)} />
      </div>

      {/* 2. CATEGORIES BAR (Direct Category Access) */}
      <section className="jewelia-categories-section">

        <div className="categories-pills-row">
          <button 
            className={`category-pill ${!selectedCategory ? 'active' : ''}`}
            onClick={() => setSelectedCategory('')}
          >
            <span className="pill-icon">💎</span>
            <span className="pill-text">{t('allCategories') || (lang === 'ar' ? 'جميع الفئات' : 'Toutes les catégories')}</span>
          </button>
          {categories.map(cat => (
            <button 
              key={cat.id}
              className={`category-pill ${selectedCategory === cat.id ? 'active' : ''}`}
              onClick={() => setSelectedCategory(selectedCategory === cat.id ? '' : cat.id)}
            >
              <span className="pill-icon">{cat.icon || '💎'}</span>
              <span className="pill-text">{(lang === 'ar' && cat.nom_ar) ? cat.nom_ar : (cat.nom_fr || cat.nom)}</span>
            </button>
          ))}
        </div>
      </section>

      {/* LUXURY TRUST PILLARS BANNER */}
      <div className="hero-trust-banner hide-on-mobile">
        <div className="trust-item">
          <div className="trust-icon">🇲🇦</div>
          <div className="trust-text">
            <strong>{lang === 'ar' ? 'طابع وضمان الدولة' : 'Poinçon d\'État Garanti'}</strong>
            <span>{lang === 'ar' ? 'ذهب عيار 18 قيراط / 750‰ معتمد' : 'Or 18K / 750‰ titré & certifié'}</span>
          </div>
        </div>
        <div className="trust-item">
          <div className="trust-icon">💎</div>
          <div className="trust-text">
            <strong>{lang === 'ar' ? 'فحص وخبرة الصياغة' : 'Expertise Joaillière'}</strong>
            <span>{lang === 'ar' ? 'فحص دقيق وشامل في الورشة' : 'Contrôle systématique en atelier'}</span>
          </div>
        </div>
        <div className="trust-item">
          <div className="trust-icon">🛡️</div>
          <div className="trust-text">
            <strong>{lang === 'ar' ? 'أداء آمن وموثوق' : 'Paiement Sécurisé'}</strong>
            <span>{lang === 'ar' ? 'عند الاستلام أو بالبطاقة البنكية' : 'À la livraison ou par Carte'}</span>
          </div>
        </div>
        <div className="trust-item">
          <div className="trust-icon">⚡</div>
          <div className="trust-text">
            <strong>{lang === 'ar' ? 'توصيل لجميع مدن المغرب' : 'Livraison au Maroc'}</strong>
            <span>{lang === 'ar' ? 'شحن سري ومضمون لجميع المدن' : 'Expédition discrète et soignée'}</span>
          </div>
        </div>
      </div>

      {/* SEARCH SHORTCUT SUGGESTIONS (Refined Modern Glass Chips) */}
      <div className="search-suggestions-row hide-on-mobile">
        <span className="suggestions-label">{lang === 'ar' ? '💡 اقتراحات :' : '💡 Suggestions :'}</span>
        <div className="suggestions-chips-wrap">
          {popularSuggestions.map((tag, i) => (
            <button 
              key={i}
              onClick={() => setSearchQuery(tag.label)}
              className="suggestion-tag-btn"
            >
              <span className="suggestion-icon">{tag.icon}</span>
              <span>{tag.label}</span>
            </button>
          ))}
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')}
              className="suggestion-clear-btn"
            >
              {lang === 'ar' ? 'مسح البحث ✕' : 'Effacer la recherche ✕'}
            </button>
          )}
        </div>
      </div>

      {/* 3. MARKETPLACE CATALOGUE PRINCIPAL */}
      <div className={`marketplace-layout ${!showDesktopFilters ? 'filters-collapsed' : ''}`}>
        {/* Desktop Sidebar Filters */}
        {showDesktopFilters && (
        <aside className="filters-panel hide-on-mobile">
          <div className="filters-panel-header">
            <div className="filters-header-title">
              <span className="filters-lightning">⚡</span>
              <h3>{lang === 'ar' ? 'تصفية النتائج' : 'Filtres de Recherche'}</h3>
            </div>
            <button 
              onClick={resetAllFilters}
              className="filters-reset-btn"
            >
              {lang === 'ar' ? 'إعادة ضبط' : 'Réinitialiser'}
            </button>
          </div>

          {/* Universe Filter */}
          <div className="filter-group">
            <label className="filter-label">{lang === 'ar' ? 'نوع المعروضات' : 'Univers de Vente'}</label>
            <div className="filter-universe-options">
              <button 
                onClick={() => setSaleUniverse('ALL')}
                className={`filter-universe-btn ${saleUniverse === 'ALL' && !dealsOnly ? 'active' : ''}`}
              >
                <span>💎 {lang === 'ar' ? 'جميع المجوهرات' : 'Tous les bijoux'}</span>
                <span className="count-tag">{products.length}</span>
              </button>

              <button 
                onClick={() => setSaleUniverse('FIRST_HAND')}
                className={`filter-universe-btn first ${saleUniverse === 'FIRST_HAND' ? 'active' : ''}`}
              >
                <span>✨ {lang === 'ar' ? 'مجوهرات جديدة' : 'Première Main (Neuf)'}</span>
                <span className="count-tag">{products.filter(p => p.type_vente === 'FIRST_HAND' || (p.type_vente === 'direct' && p.etat === 'Neuf')).length}</span>
              </button>

              <button 
                onClick={() => setSaleUniverse('SECOND_HAND')}
                className={`filter-universe-btn second ${saleUniverse === 'SECOND_HAND' ? 'active' : ''}`}
              >
                <span>♻️ {lang === 'ar' ? 'مجوهرات مستعملة' : 'Seconde Main (Occasion)'}</span>
                <span className="count-tag second">{products.filter(p => p.type_vente === 'SECOND_HAND' || (p.type_vente === 'direct' && p.etat !== 'Neuf') || p.type_vente === 'OCCASION').length}</span>
              </button>
            </div>
          </div>

          {/* Prix Max */}
          <div className="filter-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <label className="filter-label" style={{ margin: 0 }}>{lang === 'ar' ? 'الميزانية القصوى' : 'Budget Max'}</label>
              <div className={`sheet-luxury-price-badge ${priceMax >= 35000 ? 'max-unlimited' : ''}`} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
                {priceMax >= 35000 ? (
                  <span className="badge-unlimited">{lang === 'ar' ? '✨ الكل (بدون سقف)' : '✨ Illimité (Tous)'}</span>
                ) : (
                  <>
                    <span className="badge-prefix">{lang === 'ar' ? 'حتى' : 'Jusqu\'à'}</span>
                    <strong className="badge-amount">{String(Math.round(priceMax || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')}</strong>
                    <span className="badge-currency">{lang === 'ar' ? 'د.م' : 'DH'}</span>
                  </>
                )}
              </div>
            </div>
            <input 
              type="range"
              min="500"
              max="35000"
              step="500"
              value={priceMax}
              onChange={e => setPriceMax(parseFloat(e.target.value))}
              className="filter-range-input sheet-range-slider"
              dir="ltr"
              style={{
                background: `linear-gradient(to right, #d4af37 0%, #d4af37 ${Math.min(100, Math.max(0, ((priceMax - 500) / 34500) * 100))}%, #e2e8f0 ${Math.min(100, Math.max(0, ((priceMax - 500) / 34500) * 100))}%, #e2e8f0 100%)`
              }}
            />
            <div className="sheet-range-bounds range-labels-row" dir="ltr">
              <span className="bound-min">500 {lang === 'ar' ? 'د.م' : 'DH'}</span>
              <span className="bound-mid">15 000 {lang === 'ar' ? 'د.م' : 'DH'}</span>
              <span className="bound-max">35 000+ {lang === 'ar' ? 'د.م' : 'DH'}</span>
            </div>
          </div>

          {/* Matière */}
          <div className="filter-group">
            <label className="filter-label">{lang === 'ar' ? 'المعدن والمادة' : 'Matière & Métal'}</label>
            <select 
              value={selectedMaterial}
              onChange={e => setSelectedMaterial(e.target.value)}
              className="filter-select-control"
            >
              <option value="ALL">{lang === 'ar' ? 'جميع المواد' : 'Toutes les matières'}</option>
              <option value="Or">{lang === 'ar' ? '🥇 ذهب' : '🥇 Or'}</option>
              <option value="Argent">{lang === 'ar' ? '▫️ فضة' : '▫️ Argent'}</option>
              <option value="Piece Rare">{lang === 'ar' ? '🪙 قطعة نادرة' : '🪙 Pièce rare'}</option>
              <option value="Diamant">{lang === 'ar' ? '💠 ألماس وسوليتير' : '💠 Diamant & Solitaire'}</option>
              <option value="Plaqué or">{lang === 'ar' ? '✨ مطلي بالذهب' : '✨ Plaqué or'}</option>
              <option value="Acier">{lang === 'ar' ? '⚙️ فولاذ مقاوم للصدأ' : '⚙️ Acier inoxydable'}</option>
            </select>
          </div>

          {/* État */}
          <div className="filter-group">
            <label className="filter-label">{lang === 'ar' ? 'حالة القطعة' : 'État du bijou'}</label>
            <select 
              value={selectedCondition}
              onChange={e => setSelectedCondition(e.target.value)}
              className="filter-select-control"
            >
              <option value="ALL">{lang === 'ar' ? 'جميع الحالات' : 'Tous les états'}</option>
              <option value="Neuf">{lang === 'ar' ? 'جديد (مع البطاقة)' : 'Neuf (avec étiquette)'}</option>
              <option value="Comme neuf">{lang === 'ar' ? 'كالجديد (لم يلبس)' : 'Comme neuf (jamais porté)'}</option>
              <option value="Excellent état">{lang === 'ar' ? 'حالة ممتازة (مصقول)' : 'Excellent état (poli)'}</option>
              <option value="Très bon état">{lang === 'ar' ? 'حالة جيدة جداً' : 'Très bon état'}</option>
              <option value="Bon état">{lang === 'ar' ? 'حالة جيدة' : 'Bon état'}</option>
            </select>
          </div>

          {/* Style */}
          <div className="filter-group">
            <label className="filter-label">{lang === 'ar' ? 'النمط والتصميم' : 'Style & Allure'}</label>
            <select 
              value={selectedStyle}
              onChange={e => setSelectedStyle(e.target.value)}
              className="filter-select-control"
            >
              <option value="ALL">{lang === 'ar' ? 'جميع الأنماط' : 'Tous les styles'}</option>
              <option value="Moderne">{lang === 'ar' ? 'عصري وناعم' : 'Moderne & Épuré'}</option>
              <option value="Classique">{lang === 'ar' ? 'كلاسيكي أنيق' : 'Classique Chic'}</option>
              <option value="Traditionnel">{lang === 'ar' ? 'تقليدي مغربي' : 'Traditionnel Marocain'}</option>
              <option value="Artisanal">{lang === 'ar' ? 'حرفي / صناعة يدوية' : 'Artisanal & Fait main'}</option>
              <option value="Vintage">{lang === 'ar' ? 'فينتاج وأثري' : 'Vintage & Ancien'}</option>
              <option value="Luxe">{lang === 'ar' ? 'مجوهرات فاخرة' : 'Haute Joaillerie'}</option>
              <option value="Minimaliste">{lang === 'ar' ? 'بسيط مينيست' : 'Minimaliste'}</option>
            </select>
          </div>

          {/* Special toggles */}
          <div className="filter-group">
            <label className="filter-checkbox-item">
              <input 
                type="checkbox" 
                checked={verifiedOnly}
                onChange={e => setVerifiedOnly(e.target.checked)}
                className="filter-checkbox-input"
              />
              <div className="checkbox-text-wrap">
                <strong>{lang === 'ar' ? '🛡️ مفحوص وموثق 100%' : '🛡️ 100% Vérifié & Expertisé'}</strong>
                <span>{lang === 'ar' ? 'طابع الدولة وشهادة الأصالة مضمونة' : 'Poinçon d\'État et certificat garantis'}</span>
              </div>
            </label>

            <label className="filter-checkbox-item" style={{ marginTop: '10px' }}>
              <input 
                type="checkbox" 
                checked={dealsOnly}
                onChange={e => setDealsOnly(e.target.checked)}
                className="filter-checkbox-input"
              />
              <div className="checkbox-text-wrap">
                <strong>{lang === 'ar' ? '🔥 عروض وتخفيضات خاصة' : '🔥 Bonnes Affaires & Remises'}</strong>
                <span>{lang === 'ar' ? 'قطع بأسعار مخفضة ومميزة' : 'Pièces avec réduction de prix'}</span>
              </div>
            </label>
          </div>
        </aside>
        )}

        {/* Products Grid & Mobile Feed */}
        <main style={{ width: '100%' }}>
          {/* Header Bar */}
          <div className="products-grid-header">
            <div className="products-count-text">
              <span className="results-badge">{loading ? '…' : sortedProducts.length}</span>
              <span>{lang === 'ar' ? 'قطعة مجوهرات متوفرة' : 'bijoux disponibles'}</span>
              {selectedCity && (
                <span className="city-filter-highlight" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  {lang === 'ar' ? 'في' : 'à'} <strong>{getCityDisplayName(selectedCity, lang)}</strong>
                  {(onSelectCity || setSelectedCity) && (
                    <button
                      type="button"
                      onClick={() => (onSelectCity || setSelectedCity)('')}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#ef4444',
                        cursor: 'pointer',
                        padding: '0 2px',
                        fontSize: '0.85rem',
                        fontWeight: 900
                      }}
                      title={lang === 'ar' ? 'إلغاء تصفية المدينة' : 'Supprimer le filtre ville'}
                    >
                      ✕
                    </button>
                  )}
                </span>
              )}
              {saleUniverse === 'FIRST_HAND' && <span className="universe-tag-first"> • {lang === 'ar' ? '✨ مجوهرات جديدة' : '✨ Première Main'}</span>}
              {saleUniverse === 'SECOND_HAND' && <span className="universe-tag-second"> • {lang === 'ar' ? '♻️ مجوهرات مستعملة' : '♻️ Seconde Main'}</span>}
              {saleUniverse === 'AUCTION' && <span className="universe-tag-first" style={{ background: '#fee2e2', color: '#dc2626', borderColor: '#fca5a5' }}> • {lang === 'ar' ? '🔨 مزادات مباشرة' : '🔨 Enchères en Direct'}</span>}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setShowDesktopFilters(prev => !prev)}
                className="hide-on-mobile"
                style={{
                  background: showDesktopFilters ? 'rgba(212, 175, 55, 0.12)' : 'var(--bg-surface)',
                  border: '1px solid var(--border-gold)',
                  borderRadius: '8px',
                  padding: '6px 12px',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  color: 'var(--primary-gold)',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'all 0.2s ease'
                }}
                title={showDesktopFilters ? (lang === 'ar' ? 'إخفاء الفلاتر لتوسيع العرض' : 'Masquer les filtres pour agrandir la grille') : (lang === 'ar' ? 'إظهار الفلاتر' : 'Afficher les filtres')}
              >
                <span>🎛️</span>
                <span>{showDesktopFilters ? (lang === 'ar' ? 'إخفاء الفلاتر' : 'Masquer filtres') : (lang === 'ar' ? 'إظهار الفلاتر' : 'Afficher filtres')}</span>
              </button>

              <div className="density-toggle-group hide-on-mobile" style={{ display: 'inline-flex', background: 'var(--bg-surface)', border: '1px solid var(--border-gold)', borderRadius: '8px', overflow: 'hidden' }}>
                <button
                  type="button"
                  onClick={() => setGridDensity('compact')}
                  style={{
                    background: gridDensity === 'compact' ? 'var(--primary-gold)' : 'transparent',
                    color: gridDensity === 'compact' ? '#ffffff' : 'var(--text-gray)',
                    border: 'none',
                    padding: '5px 10px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                  title={lang === 'ar' ? 'عرض مكثف (المزيد من القطع في كل صف)' : 'Grille compacte (plus d\'articles par ligne)'}
                >
                  <span>⊞</span>
                  <span>{lang === 'ar' ? 'مكثف' : 'Compact'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGridDensity('standard')}
                  style={{
                    background: gridDensity === 'standard' ? 'var(--primary-gold)' : 'transparent',
                    color: gridDensity === 'standard' ? '#ffffff' : 'var(--text-gray)',
                    border: 'none',
                    padding: '5px 10px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                  title={lang === 'ar' ? 'عرض كلاسيكي' : 'Grille standard'}
                >
                  <span>⊟</span>
                  <span>{lang === 'ar' ? 'عادي' : 'Standard'}</span>
                </button>
              </div>

              <span style={{ fontSize: '0.84rem', color: 'var(--text-gray)' }} className="hide-on-mobile">{lang === 'ar' ? 'ترتيب حسب :' : 'Trier par :'}</span>
              <select 
                value={sortBy}
                onChange={e => setSortBy(e.target.value)}
                className="products-sort-select"
              >
                <option value="newest">{lang === 'ar' ? '🕒 الأحدث أولاً' : '🕒 Plus récents d\'abord'}</option>
                <option value="popular">{lang === 'ar' ? '⭐ الأكثر طلباً' : '⭐ Plus populaires'}</option>
                <option value="price_asc">{lang === 'ar' ? '💰 السعر: تصاعدي' : '💰 Prix croissant'}</option>
                <option value="price_desc">{lang === 'ar' ? '💎 السعر: تنازلي' : '💎 Prix décroissant'}</option>
                <option value="rating">{lang === 'ar' ? '🏆 الأعلى تقييماً' : '🏆 Meilleures notes'}</option>
              </select>
            </div>
          </div>

          {/* Active Search Notification Banner */}
          {searchQuery && (
            <div style={{
              background: 'rgba(212, 175, 55, 0.08)',
              border: '1px solid rgba(212, 175, 55, 0.28)',
              borderRadius: '10px',
              padding: '10px 16px',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '1.2rem' }}>🔍</span>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-dark)' }}>
                  {lang === 'ar' ? 'نتائج البحث عن :' : 'Résultats pour :'} <strong style={{ color: 'var(--primary-gold)' }}>« {searchQuery} »</strong> ({loading ? '…' : sortedProducts.length})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(212, 175, 55, 0.4)',
                  borderRadius: '6px',
                  color: 'var(--primary-gold)',
                  padding: '4px 10px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                ✕ {lang === 'ar' ? 'مسح البحث' : 'Effacer le filtre'}
              </button>
            </div>
          )}

          {/* Keep a loading state distinct from a genuinely empty result set. */}
          {loading ? (
            <div className="catalog-loading-grid" role="status" aria-live="polite" aria-label={lang === 'ar' ? 'جاري تحميل المجوهرات' : 'Chargement du catalogue'}>
              <span className="sr-only">{lang === 'ar' ? 'جاري تحميل المجوهرات…' : 'Chargement du catalogue…'}</span>
              {Array.from({ length: 6 }, (_, index) => <div className="catalog-loading-card" key={index} aria-hidden="true" />)}
            </div>
          ) : sortedProducts.length === 0 ? (
            <div className="empty-results-box" role="region" aria-label={lang === 'ar' ? 'نتائج فارغة' : 'Aucun résultat'}>
              <span className="empty-results-icon" aria-hidden="true" style={{ fontSize: '3.5rem', display: 'block', marginBottom: '16px' }}>🔍</span>
              <h3 className="empty-results-title" style={{ fontSize: '1.4rem', marginBottom: '8px', color: 'var(--text-dark)', fontWeight: 700 }}>
                {searchQuery ? (
                  lang === 'ar' ? (
                    <>لم نجد أي قطعة تطابق <span className="empty-results-highlight" style={{ color: 'var(--primary-gold)' }}>« {searchQuery} »</span></>
                  ) : (
                    <>Aucun bijou ne correspond à <span className="empty-results-highlight" style={{ color: 'var(--primary-gold)' }}>« {searchQuery} »</span></>
                  )
                ) : (
                  lang === 'ar' ? 'لم يتم العثور على قطع تطابق البحث' : 'Aucun bijou correspondant trouvé'
                )}
              </h3>
              <p className="empty-results-desc" style={{ color: 'var(--text-gray)', fontSize: '0.92rem', marginBottom: '18px', maxWidth: '420px', margin: '0 auto 18px' }}>
                {lang === 'ar' 
                  ? 'جرب البحث بكلمات أخرى (مثل: خاتم، سوار، ذهب 18، ألماس) أو اضغط على أحد الاقتراحات السريعة أدناه.' 
                  : 'Essayez une autre recherche (ex: bague, bracelet, or 18k, diamant) ou cliquez sur une suggestion ci-dessous.'
                }
              </p>

              {/* Quick suggestions in empty state */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center', marginBottom: '20px' }}>
                {(lang === 'ar' ? [
                  { label: '💍 خواتم ذهب', q: 'خاتم' },
                  { label: '👑 أساور 18K', q: 'سوار' },
                  { label: '📿 سلاسل وقلادات', q: 'سلسلة' },
                  { label: '💎 ألماس وسوليتير', q: 'الماس' },
                  { label: '🔨 مزادات مباشرة', q: 'مزاد' },
                  { label: '🔥 هميزات مستعملة', q: 'مستعمل' }
                ] : [
                  { label: '💍 Bagues en Or', q: 'bague' },
                  { label: '👑 Bracelets 18K', q: 'bracelet' },
                  { label: '📿 Colliers & Pendentifs', q: 'collier' },
                  { label: '💎 Diamants', q: 'diamant' },
                  { label: '🔨 Enchères', q: 'enchere' },
                  { label: '🔥 Affaires Seconde Main', q: 'occasion' }
                ]).map((sug, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSearchQuery(sug.q)}
                    style={{
                      background: 'rgba(212, 175, 55, 0.12)',
                      border: '1px solid rgba(212, 175, 55, 0.35)',
                      borderRadius: '16px',
                      padding: '6px 14px',
                      fontSize: '0.84rem',
                      color: 'var(--primary-gold)',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    {sug.label}
                  </button>
                ))}
              </div>

              <button onClick={resetAllFilters} className="btn-jewelia-primary">
                {lang === 'ar' ? 'إعادة ضبط كافة الفلاتر' : 'Réinitialiser tous les filtres'}
              </button>
            </div>
          ) : (
            <>
              {/* MOBILE SECTION HEADER: أحدث العروض + عرض الكل */}
              <div className="mobile-souq-section-header show-on-mobile-only" dir={isRtl ? 'rtl' : 'ltr'}>
                <div className="souq-section-title-group">
                  <span className="souq-section-diamond-circle" aria-hidden="true">
                    <svg width="16" height="15" viewBox="0 0 36 30" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <polygon points="10,5 26,5 32,12 18,28 4,12" fill="#CFA144" stroke="#9B711C" strokeWidth="1.2" />
                      <polygon points="10,5 26,5 22,12 14,12" fill="#FFF1BD" opacity="0.6" />
                      <line x1="4" y1="12" x2="32" y2="12" stroke="#FFF6D8" strokeWidth="1" opacity="0.75" />
                    </svg>
                  </span>
                  <h2 className="souq-section-heading">
                    {selectedCategory
                      ? (() => {
                          const catObj = categories.find(c => c.id === selectedCategory);
                          return catObj ? ((lang === 'ar' && catObj.nom_ar) ? catObj.nom_ar : (catObj.nom_fr || catObj.nom)) : (lang === 'ar' ? 'أحدث العروض' : 'Dernières offres');
                        })()
                      : (saleUniverse === 'AUCTION'
                        ? (lang === 'ar' ? 'مزادات مباشرة' : 'Enchères en direct')
                        : (lang === 'ar' ? 'أحدث العروض' : 'Dernières offres'))}
                  </h2>
                </div>

                <button
                  type="button"
                  className="souq-section-view-all"
                  onClick={() => {
                    const hasActiveFilter = Boolean(selectedCategory || searchQuery || selectedCity || dealsOnly || saleUniverse !== 'ALL' || priceMax < 35000);
                    if (hasActiveFilter) {
                      resetAllFilters();
                    } else {
                      setMobileVisibleCount(sortedProducts.length);
                    }
                  }}
                >
                  <span>{lang === 'ar' ? 'عرض الكل' : 'Voir tout'}</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {isRtl ? <polyline points="15 18 9 12 15 6" /> : <polyline points="9 18 15 12 9 6" />}
                  </svg>
                </button>
              </div>

              {/* MOBILE FEED (2-Column Luxury Grid matching mockup) */}
              <div className={`mobile-avito-products-container ${mobileViewMode === 'list' ? 'mode-list' : 'mode-grid'} show-on-mobile-only`}>
                {mobileDisplayProducts.map(product => (
                  <MobileProductCard 
                    key={product.id}
                    product={product}
                    onSelectProduct={onSelectProduct}
                    viewMode={mobileViewMode}
                    onToggleCompare={onToggleCompare}
                    isCompared={comparedProductIds.includes(product.id)}
                    onOpenChatWithSeller={onOpenChatWithSeller}
                  />
                ))}
              </div>

              {/* MOBILE PAGINATION & LOAD ON DEMAND CONTROLS */}
              {sortedProducts.length > MOBILE_PAGE_SIZE && (
                <div className="mobile-pagination-section show-on-mobile-only">
                  {/* Mode Switch Tabs: À la demande vs Par page */}
                  <div className="mobile-pagination-mode-switch">
                    <button
                      type="button"
                      className={`mobile-mode-pill-btn ${mobilePaginationMode === 'demand' ? 'active' : ''}`}
                      onClick={() => setMobilePaginationMode('demand')}
                    >
                      ⚡ {lang === 'ar' ? `عرض تدريجي (${Math.min(mobileVisibleCount, sortedProducts.length)}/${sortedProducts.length})` : `À la demande (${Math.min(mobileVisibleCount, sortedProducts.length)}/${sortedProducts.length})`}
                    </button>
                    <button
                      type="button"
                      className={`mobile-mode-pill-btn ${mobilePaginationMode === 'page' ? 'active' : ''}`}
                      onClick={() => setMobilePaginationMode('page')}
                    >
                      📄 {lang === 'ar' ? `بالصفحات (${mobileCurrentPage}/${totalMobilePages})` : `Par page (${mobileCurrentPage}/${totalMobilePages})`}
                    </button>
                  </div>

                  {/* Mode 1: À la demande (Load More 10 by 10) */}
                  {mobilePaginationMode === 'demand' ? (
                    <div className="mobile-demand-container">
                      <div className="mobile-demand-progress-header">
                        <span className="progress-text">
                          {lang === 'ar' ? (
                            <>عرض <strong>{Math.min(mobileVisibleCount, sortedProducts.length)}</strong> من أصل <strong>{sortedProducts.length}</strong> قطعة مجوهرات</>
                          ) : (
                            <>Affichage de <strong>{Math.min(mobileVisibleCount, sortedProducts.length)}</strong> sur <strong>{sortedProducts.length}</strong> bijoux</>
                          )}
                        </span>
                        <span className="progress-pct">
                          {Math.round((Math.min(mobileVisibleCount, sortedProducts.length) / sortedProducts.length) * 100)}%
                        </span>
                      </div>
                      <div className="mobile-progress-bar-wrap">
                        <div 
                          className="mobile-progress-bar-fill" 
                          style={{ width: `${(Math.min(mobileVisibleCount, sortedProducts.length) / sortedProducts.length) * 100}%` }}
                        />
                      </div>

                      {mobileVisibleCount < sortedProducts.length ? (
                        <div className="mobile-demand-actions">
                          <button
                            type="button"
                            className="mobile-load-more-btn"
                            onClick={() => setMobileVisibleCount(prev => Math.min(prev + MOBILE_PAGE_SIZE, sortedProducts.length))}
                          >
                            <span>{lang === 'ar' ? 'عرض 10 مجوهرات إضافية ▾' : 'Afficher 10 bijoux de plus ▾'}</span>
                            <span className="load-more-badge">+{Math.min(MOBILE_PAGE_SIZE, sortedProducts.length - mobileVisibleCount)}</span>
                          </button>
                          
                          {sortedProducts.length - mobileVisibleCount > MOBILE_PAGE_SIZE && (
                            <button
                              type="button"
                              className="mobile-load-all-link"
                              onClick={() => setMobileVisibleCount(sortedProducts.length)}
                            >
                              {lang === 'ar' ? `عرض الكل (${sortedProducts.length} قطعة)` : `Tout afficher (${sortedProducts.length} pièces)`}
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="mobile-all-loaded-banner">
                          <span>✨ {lang === 'ar' ? `تم عرض جميع قطع المجوهرات المتوفرة (${sortedProducts.length} قطعة)` : `Tous les ${sortedProducts.length} bijoux disponibles sont affichés`}</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    /* Mode 2: Pagination Numérotée (1, 2, 3...) */
                    <div className="mobile-page-container">
                      <div className="mobile-pagination-controls">
                        <button
                          type="button"
                          className="mobile-nav-btn prev"
                          disabled={mobileCurrentPage <= 1}
                          onClick={() => {
                            setMobileCurrentPage(p => Math.max(1, p - 1));
                            const el = document.querySelector('.mobile-avito-products-container') || document.querySelector('.products-grid-header');
                            el?.scrollIntoView({ behavior: 'smooth' });
                          }}
                        >
                          {lang === 'ar' ? 'السابق ‹' : '‹ Précédent'}
                        </button>

                        <div className="mobile-pages-list">
                          {Array.from({ length: totalMobilePages }, (_, idx) => idx + 1).map(page => (
                            <button
                              key={page}
                              type="button"
                              className={`mobile-page-num-btn ${mobileCurrentPage === page ? 'active' : ''}`}
                              onClick={() => {
                                setMobileCurrentPage(page);
                                const el = document.querySelector('.mobile-avito-products-container') || document.querySelector('.products-grid-header');
                                el?.scrollIntoView({ behavior: 'smooth' });
                              }}
                            >
                              {page}
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          className="mobile-nav-btn next"
                          disabled={mobileCurrentPage >= totalMobilePages}
                          onClick={() => {
                            setMobileCurrentPage(p => Math.min(totalMobilePages, p + 1));
                            const el = document.querySelector('.mobile-avito-products-container') || document.querySelector('.products-grid-header');
                            el?.scrollIntoView({ behavior: 'smooth' });
                          }}
                        >
                          {lang === 'ar' ? '› التالي' : 'Suivant ›'}
                        </button>
                      </div>

                      <div className="mobile-pages-summary">
                        {lang === 'ar' ? (
                          `الصفحة ${mobileCurrentPage} من ${totalMobilePages} • المجوهرات من ${(mobileCurrentPage - 1) * MOBILE_PAGE_SIZE + 1} إلى ${Math.min(mobileCurrentPage * MOBILE_PAGE_SIZE, sortedProducts.length)} من ${sortedProducts.length}`
                        ) : (
                          <>Page {mobileCurrentPage} sur {totalMobilePages} • Bijoux {(mobileCurrentPage - 1) * MOBILE_PAGE_SIZE + 1} à {Math.min(mobileCurrentPage * MOBILE_PAGE_SIZE, sortedProducts.length)} sur {sortedProducts.length}</>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* DESKTOP GRID (High-Density Multi-Article Luxury Grid) */}
              {!isMobileViewport && (
                <div className={`products-grid density-${gridDensity} hide-on-mobile`}>
                  {sortedProducts.map(product => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onSelectProduct={onSelectProduct}
                      onOpenChatWithSeller={onOpenChatWithSeller}
                      viewMode="desktop"
                      isMobile={false}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* 4. LES DEUX UNIVERS CARDS (Desktop bottom section) */}
      <section className="jewelia-universes-section hide-on-mobile" style={{ marginTop: '50px', marginBottom: '40px' }}>
        <div className="universes-grid">
          {/* Première Main */}
          <div 
            className="universe-card first-hand"
            onClick={() => {
              setSaleUniverse('FIRST_HAND');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <div>
              <div className="universe-header-tag">
                <span>{lang === 'ar' ? '✨ مجوهرات جديدة' : '✨ PREMIÈRE MAIN'}</span>
              </div>
              <h3 className="universe-title">
                {lang === 'ar' ? '« مجوهرات جديدة مباشرة من كبار الصاغة المعتمدين »' : '« Des bijoux neufs, directement des bijouteries certifiées »'}
              </h3>
              <p className="universe-desc">
                {lang === 'ar' 
                  ? 'اكتشفوا تشكيلات حصرية من شركائنا الصاغة مع ضمان رسمي وطابع الدولة وتعديل المقاس مجاناً.'
                  : 'Découvrez les collections exclusives de joailliers partenaires avec garantie officielle, poinçon d\'État et mise à taille offerte.'
                }
              </p>
            </div>
            <button className="universe-btn">
              {t('universeFirstHandBtn')} ↑
            </button>
          </div>

          {/* Seconde Main */}
          <div 
            className="universe-card second-hand"
            onClick={() => {
              setSaleUniverse('SECOND_HAND');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <div>
              <div className="universe-header-tag">
                <span>{lang === 'ar' ? '♻️ مجوهرات مستعملة' : '♻️ SECONDE MAIN'}</span>
              </div>
              <h3 className="universe-title">
                {lang === 'ar' ? '« مجوهرات مستعملة موثقة تمنح حياة ثانية »' : '« Des bijoux d\'occasion authentifiés pour une seconde vie »'}
              </h3>
              <p className="universe-desc">
                {lang === 'ar'
                  ? 'قطع أثرية ونادرة ومجوهرات ثمينة معروضة من أفراد، مفحوصة ومختبرة بدقة من خبرائنا قبل الشحن.'
                  : 'Pièces vintage rares et bijoux précieux proposés par des particuliers. Contrôlés, expertisés et testés par nos experts avant envoi.'
                }
              </p>
            </div>
            <button className="universe-btn">
              {t('universeSecondHandBtn')} ↑
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
