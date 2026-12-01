import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage, translateCityToArabic } from '../../context/LanguageContext';

function formatRelativeTime(dateStr, isAr) {
  if (!dateStr) return isAr ? 'حديثاً' : 'Récent';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return isAr ? 'حديثاً' : 'Récent';

  const diffMs = Math.max(0, Date.now() - parsed.getTime());
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return isAr ? 'الآن' : "À l'instant";
  if (mins < 60) return isAr ? `منذ ${mins} دقيقة` : `Il y a ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) {
    if (isAr) {
      if (hours === 1) return 'منذ ساعة';
      if (hours === 2) return 'منذ ساعتين';
      if (hours <= 10) return `منذ ${hours} ساعات`;
      return `منذ ${hours} ساعة`;
    }
    return `Il y a ${hours} h`;
  }
  const days = Math.floor(hours / 24);
  if (days < 30) {
    if (isAr) {
      if (days === 1) return 'منذ يوم';
      if (days === 2) return 'منذ يومين';
      if (days <= 10) return `منذ ${days} أيام`;
      return `منذ ${days} يوم`;
    }
    return `Il y a ${days} j`;
  }
  const months = Math.floor(days / 30);
  return isAr ? `منذ ${months} شهر` : `Il y a ${months} mois`;
}

function getPurityTitration(product) {
  const mat = String(product?.matiere || '').toLowerCase();
  if (mat.includes('argent') || mat.includes('silver')) return '1000';
  const pure = String(product?.purete || '18k').toLowerCase();
  if (pure.includes('24')) return '999';
  if (pure.includes('22')) return '916';
  if (pure.includes('21')) return '875';
  if (pure.includes('14')) return '585';
  if (pure.includes('925') || pure.includes('1000')) return '1000';
  return '750';
}

export default function MobileProductCard({
  product,
  onSelectProduct,
  viewMode = 'grid', // 'grid' (2 columns — default luxury mockup) or 'list'
  onToggleCompare,
  isCompared = false,
  onOpenChatWithSeller
}) {
  const { lang } = useLanguage();
  const { user, toggleFavorite } = useAuth();
  const isAr = lang === 'ar';

  const displayTitle = (isAr && product.titre_ar)
    ? product.titre_ar
    : (product.titre_fr || product.titre || (isAr ? 'قطعة مجوهرات' : 'Bijou Précieux'));

  const isSold = product.etat === 'Vendu' || product.disponibilite === 'vendu' || product.disponibilite === 'archive_vendu';
  const isAuction = !isSold && (product.disponibilite === 'enchere' || product.type_vente === 'AUCTION');
  const isFavorited = Boolean(user?.favoris?.includes(product.id));

  const productImages = product.images && product.images.length > 0
    ? product.images
    : ['https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=600&auto=format&fit=crop&q=80'];

  const realGramme = product.gramme !== undefined && product.gramme !== null && product.gramme !== ''
    ? Number(product.gramme)
    : (product.poids !== undefined && product.poids !== null && product.poids !== '' ? Number(product.poids) : null);

  const weightFormatted = realGramme && !Number.isNaN(realGramme) && realGramme > 0
    ? (Number.isInteger(realGramme) ? realGramme.toFixed(1) : Number(realGramme).toFixed(2).replace(/0$/, ''))
    : null;

  const effectivePrice = product.prix ? parseFloat(product.prix) : 0;
  const prixGramme = (product.prix_gramme && Number(product.prix_gramme) > 0)
    ? Number(product.prix_gramme)
    : (realGramme > 0 && effectivePrice > 0 ? Math.round(effectivePrice / realGramme) : null);

  const titration = getPurityTitration(product);
  const cityDisplay = isAr ? translateCityToArabic(product.city) : (product.city || 'Casablanca');
  const timeDisplay = formatRelativeTime(product.date_creation || product.created_at, isAr);

  const formattedPrice = effectivePrice > 0
    ? effectivePrice.toLocaleString('en-US', { maximumFractionDigits: 0 })
    : (isAr ? '—' : 'N/A');

  const handleFavoriteClick = (e) => {
    e.stopPropagation();
    if (toggleFavorite) {
      toggleFavorite(product.id);
    }
  };

  return (
    <article
      className={`mobile-souq-card ${isSold ? 'is-sold' : ''} ${viewMode === 'list' ? 'is-list' : 'is-grid'}`}
      dir={isAr ? 'rtl' : 'ltr'}
      onClick={() => onSelectProduct && onSelectProduct(product)}
    >
      {/* 1. Inset Rounded Product Photo with Overlays */}
      <div className="souq-card-media-wrap">
        <div className="souq-card-media-frame">
          <img
            src={productImages[0]}
            alt={displayTitle}
            className="souq-card-img"
            loading="lazy"
          />

          {/* Top-Start Status Pill (Right in RTL): مزاد / عرض للبيع / تم البيع */}
          {isSold ? (
            <span className="souq-card-badge badge-sold">
              <span>{isAr ? 'تم البيع' : 'Vendu'}</span>
            </span>
          ) : isAuction ? (
            <span className="souq-card-badge badge-auction">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14 13l-8.5 8.5a2.12 2.12 0 1 1-3-3L11 10" />
                <path d="M16 16l6-6" />
                <path d="M8 8l6-6" />
                <path d="M9 7l8 8" />
                <path d="M21 11l-8-8" />
              </svg>
              <span>{isAr ? 'مزاد' : 'Enchère'}</span>
            </span>
          ) : (
            <span className="souq-card-badge badge-sale">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                <line x1="7" y1="7" x2="7.01" y2="7" />
              </svg>
              <span>{isAr ? 'عرض للبيع' : 'À vendre'}</span>
            </span>
          )}

          {/* Top-End Favorite Heart Button (Left in RTL) */}
          <button
            type="button"
            className={`souq-card-fav-btn ${isFavorited ? 'is-fav' : ''}`}
            onClick={handleFavoriteClick}
            aria-label={isAr ? 'إضافة إلى المفضلة' : 'Ajouter aux favoris'}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill={isFavorited ? '#EF4444' : 'none'}
              stroke={isFavorited ? '#EF4444' : '#1E2430'}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          </button>

          {/* Bottom-End Photo Count Pill (Left in RTL) */}
          <span className="souq-card-photo-count" aria-label={`${productImages.length} photos`}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
            <span>{productImages.length}</span>
          </span>
        </div>
      </div>

      {/* 2. Luxury Minimalist Card Content */}
      <div className="souq-card-body">
        <h3 className="souq-card-title" title={displayTitle}>
          {displayTitle}
        </h3>

        {/* Weight & Titration Row */}
        <p className="souq-card-specs">
          {weightFormatted ? (
            <>
              <span>{isAr ? `الوزن: ${weightFormatted} غ` : `Poids: ${weightFormatted} g`}</span>
              <span className="souq-spec-sep">|</span>
            </>
          ) : null}
          <span>{isAr ? `العيار: ${titration}` : `Titre: ${titration}`}</span>
        </p>

        {/* Prominent Gold Price + Compact Price/g */}
        <div className="souq-card-price-row">
          <div className="souq-card-price">
            <span className="souq-price-num">{formattedPrice}</span>
            <span className="souq-price-curr">{isAr ? 'د.م.' : 'DH'}</span>
          </div>
          {prixGramme ? (
            <span className="souq-price-per-gram" title={isAr ? 'سعر الغرام' : 'Prix au gramme'}>
              {prixGramme.toLocaleString('en-US')} {isAr ? 'د.م/غ' : 'DH/g'}
            </span>
          ) : null}
        </div>

        {/* Footer: Relative Time (Start) + City Pin (End) */}
        <div className="souq-card-footer">
          <span className="souq-card-time">{timeDisplay}</span>
          <span className="souq-card-city">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            <span>{cityDisplay}</span>
          </span>
        </div>
      </div>
    </article>
  );
}
