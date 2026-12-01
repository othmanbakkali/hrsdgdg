import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage, translateCityToArabic } from '../context/LanguageContext';

function formatRelativeTime(dateStr, isAr) {
  if (!dateStr) return '';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return '';

  const diffMs = Math.max(0, Date.now() - parsed.getTime());
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return isAr ? 'الآن' : "À l'instant";
  if (mins < 60) return isAr ? `منذ ${mins} د` : `Il y a ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) {
    if (isAr) {
      if (hours === 1) return 'منذ ساعة';
      if (hours === 2) return 'منذ ساعتين';
      return `منذ ${hours} س`;
    }
    return `Il y a ${hours} h`;
  }
  const days = Math.floor(hours / 24);
  if (days < 30) {
    if (isAr) {
      if (days === 1) return 'منذ يوم';
      if (days === 2) return 'منذ يومين';
      return `منذ ${days} ي`;
    }
    return `Il y a ${days} j`;
  }
  const months = Math.floor(days / 30);
  return isAr ? `منذ ${months} شهر` : `Il y a ${months} mois`;
}

function getPurityInfo(product, isAr) {
  const mat = String(product?.matiere || '').toLowerCase();
  if (mat.includes('argent') || mat.includes('silver')) {
    return isAr ? 'فضة 1000' : 'Argent 1000';
  }
  const pure = String(product?.purete || '18k').toLowerCase();
  if (pure.includes('24')) return isAr ? 'ذهب 24K (999)' : 'Or 24K (999)';
  if (pure.includes('22')) return isAr ? 'ذهب 22K (916)' : 'Or 22K (916)';
  if (pure.includes('21')) return isAr ? 'ذهب 21K (875)' : 'Or 21K (875)';
  if (pure.includes('14')) return isAr ? 'ذهب 14K (585)' : 'Or 14K (585)';
  return isAr ? 'عيار 750 (18K)' : 'Or 18K (750)';
}

export default function ProductCard({
  product,
  onSelectProduct,
  onOpenChatWithSeller,
  viewMode = 'desktop', // 'desktop', 'grid', or 'list'
  isMobile = false
}) {
  const { lang } = useLanguage();
  const { user, toggleFavorite } = useAuth();
  const [activeImgIndex, setActiveImgIndex] = useState(0);

  const isAr = lang === 'ar';

  const displayTitle = (isAr && product.titre_ar)
    ? product.titre_ar
    : (product.titre_fr || product.titre || (isAr ? 'قطعة مجوهرات فاخرة' : 'Bijou Précieux'));

  const isSold = product.etat === 'Vendu' || product.disponibilite === 'vendu' || product.disponibilite === 'archive_vendu';
  const isAuction = !isSold && (product.disponibilite === 'enchere' || product.type_vente === 'AUCTION');
  const isSecondHand = !isSold && !isAuction && product.type_vente === 'SECOND_HAND';
  const isFavorited = Boolean(user?.favoris?.includes(product.id));
  const discountPercent = product.ancien_prix && product.ancien_prix > product.prix
    ? Math.round(((product.ancien_prix - product.prix) / product.ancien_prix) * 100)
    : 0;

  // Real grammage from database
  const realGramme = product.gramme !== undefined && product.gramme !== null && product.gramme !== ''
    ? product.gramme
    : (product.poids !== undefined && product.poids !== null && product.poids !== '' ? product.poids : null);

  const weightNum = parseFloat(realGramme || 0);
  const weightFormatted = weightNum > 0
    ? (Number.isInteger(weightNum) ? weightNum.toFixed(1) : Number(weightNum).toFixed(2).replace(/0$/, ''))
    : null;
  const effectivePrice = product.prix ? parseFloat(product.prix) : 0;
  const prixGramme = (product.prix_gramme && Number(product.prix_gramme) > 0)
    ? Number(product.prix_gramme)
    : (weightNum > 0 && effectivePrice > 0 ? Math.round(effectivePrice / weightNum) : null);

  // Multi-image list with fallback
  const productImages = product.images && product.images.length > 0
    ? product.images
    : ['https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=600&auto=format&fit=crop&q=80'];

  const hasVideo = Boolean(product.has_video || product.video);

  // Moroccan WhatsApp phone formatter
  const formatWhatsAppPhone = (rawPhone) => {
    if (!rawPhone) return '';
    let cleaned = String(rawPhone).replace(/[^0-9]/g, '');
    if (cleaned.startsWith('00212')) {
      cleaned = cleaned.substring(2);
    } else if (cleaned.startsWith('0') && cleaned.length >= 9) {
      cleaned = '212' + cleaned.substring(1);
    } else if (!cleaned.startsWith('212') && cleaned.length === 9) {
      cleaned = '212' + cleaned;
    }
    return cleaned;
  };

  const sellerRawPhone = product.vendeur_phone || product.telephone || product.phone || '';
  const sellerCleanPhone = formatWhatsAppPhone(sellerRawPhone);
  const hasValidPhone = /^212[5-7]\d{8}$/.test(sellerCleanPhone);

  // Public direct canonical product URL
  const productBaseUrl = (typeof window !== 'undefined' && window.location.origin && !window.location.origin.includes('localhost') && !window.location.origin.includes('127.0.0.1'))
    ? window.location.origin
    : 'https://hrsdgdg.sdbo.ma';
  const productUrl = `${productBaseUrl}/?product=${encodeURIComponent(product.id)}`;

  const grammageDisplay = weightFormatted
    ? `${weightFormatted} ${isAr ? 'غ' : 'g'}`
    : (isAr ? 'غير محدد' : 'Non renseigné');

  const cityDisplay = isAr ? translateCityToArabic(product.city) : (product.city || 'Casablanca');
  const timeDisplay = formatRelativeTime(product.date_creation || product.created_at, isAr);
  const purityLabel = getPurityInfo(product, isAr);

  // Pre-filled WhatsApp message
  const whatsappPreFilledText = isAr
    ? `السلام عليكم، أرغب في الحصول على معلومات حول هذه القطعة.

القطعة : ${displayTitle}
المرجع : ${product.id}
السعر : ${product.prix ? product.prix.toLocaleString('fr-FR') : 'غير محدد'} د.م
الوزن : ${grammageDisplay}
${prixGramme ? `سعر الغرام : ${prixGramme.toLocaleString('fr-FR')} درهم / غ\n` : ''}المدينة : ${cityDisplay}
رابط القطعة : ${productUrl}

هل هذه القطعة لا تزال متوفرة ؟

شكراً.`
    : `Bonjour, je souhaite avoir des informations sur cet article.

Article : ${displayTitle}
Référence : ${product.id}
Prix : ${product.prix ? product.prix.toLocaleString('fr-FR') : 'N/A'} MAD
Grammage : ${grammageDisplay}
${prixGramme ? `Prix au gramme : ${prixGramme.toLocaleString('fr-FR')} DH / g\n` : ''}Ville : ${cityDisplay}
Lien du produit : ${productUrl}

Cet article est-il toujours disponible ?

Merci.`;

  const whatsappUrl = hasValidPhone
    ? `https://wa.me/${sellerCleanPhone}?text=${encodeURIComponent(whatsappPreFilledText)}`
    : `https://wa.me/?text=${encodeURIComponent(whatsappPreFilledText)}`;

  const handleWhatsAppClick = (e) => {
    e.stopPropagation();
    if (isSold) {
      alert(isAr ? 'هذه القطعة تم بيعها.' : 'Cet article a déjà été vendu.');
      return;
    }
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  };

  const handleFavoriteClick = (e) => {
    e.stopPropagation();
    if (toggleFavorite) {
      toggleFavorite(product.id);
    }
  };

  // Condition display text
  const rawCondition = String(product.etat || '').trim();
  const normalizedCondition = isSecondHand && rawCondition.toLowerCase().includes('neuf') && !rawCondition.toLowerCase().includes('comme neuf')
    ? 'Comme neuf'
    : rawCondition;
  const normalizedConditionLower = normalizedCondition.toLowerCase();
  const etatDisplay = isSold
    ? (isAr ? 'تم البيع' : 'Vendu')
    : (isAr
      ? (normalizedCondition && (normalizedConditionLower.includes('art') || normalizedConditionLower.includes('ant') || normalizedCondition.includes('أثر') || normalizedCondition.includes('حرف') || normalizedCondition.includes('تقليد'))
        ? 'قطعة أثرية'
        : (normalizedConditionLower.includes('comme neuf')
          ? 'كالجديد'
          : (normalizedConditionLower.includes('occ') || normalizedCondition.includes('مستعمل') || isSecondHand
            ? 'مستعمل ممتاز'
            : (normalizedCondition ? (normalizedConditionLower.includes('neuf') ? 'جديد 100%' : normalizedCondition) : 'جديد 100%'))))
      : (normalizedConditionLower.includes('art') || normalizedConditionLower.includes('ant')
        ? 'Pièce antique'
        : (normalizedCondition || (isSecondHand ? 'Occasion' : 'Neuf'))));

  const formattedPrice = effectivePrice > 0
    ? effectivePrice.toLocaleString('fr-FR', { maximumFractionDigits: 0 })
    : (isAr ? 'غير محدد' : 'N/A');

  return (
    <article
      className={`web-luxury-card avito-white-card ${isSold ? 'sold-card' : (isAuction ? 'auction-card' : (isSecondHand ? 'second-hand' : 'first-hand'))} ${isMobile ? (viewMode === 'list' ? 'card-mode-list' : 'card-mode-grid') : 'desktop-card'}`}
      onClick={() => onSelectProduct && onSelectProduct(product)}
      dir={isAr ? 'rtl' : 'ltr'}
    >
      {/* 1. INSET FRAMED GALLERY WITH HOVER CAROUSEL & BOUTIQUE OVERLAYS */}
      <div className="web-card-media-shell">
        <div className="web-card-media-frame gallery-main-photo-wrap">
          <img
            src={productImages[activeImgIndex] || productImages[0]}
            alt={displayTitle}
            className="web-card-photo gallery-main-photo"
            loading="lazy"
          />

          {/* Subtle bottom vignette for readable counters */}
          <div className="web-card-photo-vignette" aria-hidden="true" />

          {/* Hover Carousel Arrows */}
          {productImages.length > 1 && (
            <>
              <button
                type="button"
                className="web-card-nav-arrow arrow-left"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImgIndex((prev) => (prev > 0 ? prev - 1 : productImages.length - 1));
                }}
                title={isAr ? 'الصورة السابقة' : 'Photo précédente'}
                aria-label={isAr ? 'الصورة السابقة' : 'Photo précédente'}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <button
                type="button"
                className="web-card-nav-arrow arrow-right"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImgIndex((prev) => (prev < productImages.length - 1 ? prev + 1 : 0));
                }}
                title={isAr ? 'الصورة التالية' : 'Photo suivante'}
                aria-label={isAr ? 'الصورة التالية' : 'Photo suivante'}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </>
          )}

          {/* Top-Start Status Pill: Vendu / Enchère / À vendre */}
          <div className="web-card-top-badges">
            {isSold ? (
              <span className="web-status-pill is-sold">
                {isAr ? 'تم البيع' : 'Vendu'}
              </span>
            ) : isAuction ? (
              <span className="web-status-pill is-auction">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M14 13l-8.5 8.5a2.12 2.12 0 1 1-3-3L11 10" />
                  <path d="M16 16l6-6" />
                  <path d="M8 8l6-6" />
                  <path d="M9 7l8 8" />
                  <path d="M21 11l-8-8" />
                </svg>
                <span>{isAr ? 'مزاد مباشر' : 'Enchère'}</span>
              </span>
            ) : (
              <span className="web-status-pill is-sale">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                  <line x1="7" y1="7" x2="7.01" y2="7" />
                </svg>
                <span>{isAr ? 'عرض للبيع' : 'À vendre'}</span>
              </span>
            )}

            {discountPercent > 0 && !isAuction && !isSold && (
              <span className="web-discount-pill">-{discountPercent}%</span>
            )}
          </div>

          {/* Top-End Frosted Heart Favorite Button */}
          <button
            type="button"
            className={`web-card-fav-btn ${isFavorited ? 'is-favorited' : ''}`}
            onClick={handleFavoriteClick}
            title={isAr ? 'إضافة للمفضلة' : 'Ajouter aux favoris'}
            aria-label={isAr ? 'إضافة للمفضلة' : 'Ajouter aux favoris'}
          >
            <svg
              width="17"
              height="17"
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

          {/* Floating Carousel Dots (Bottom Center) */}
          {productImages.length > 1 && (
            <div className="web-card-dots" aria-hidden="true">
              {productImages.slice(0, 5).map((_, idx) => (
                <span
                  key={idx}
                  className={`web-card-dot ${activeImgIndex === idx ? 'active' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImgIndex(idx);
                  }}
                />
              ))}
            </div>
          )}

          {/* Bottom-Start Condition Tag (Subtle Frosted Pill) */}
          {!isSold && (
            <span className={`web-card-condition-chip ${isSecondHand ? 'is-second' : 'is-new'}`}>
              {etatDisplay}
            </span>
          )}

          {/* Bottom-End Media Counter (Photos + Video indicator) */}
          <div className="web-card-media-counters">
            {hasVideo && (
              <span className="web-media-pill is-video" title={isAr ? 'يحتوي على فيديو' : 'Contient une vidéo'}>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
              </span>
            )}
            <span className="web-media-pill" aria-label={`${productImages.length} photos`}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
              <span>{productImages.length}</span>
            </span>
          </div>
        </div>
      </div>

      {/* 2. BOUTIQUE CARD BODY */}
      <div className="web-card-body">
        {/* Title */}
        <h4 className="web-card-title-wrap">
          <button
            type="button"
            className="web-card-title-btn avito-card-title"
            disabled={!onSelectProduct}
            onClick={(event) => {
              event.stopPropagation();
              onSelectProduct && onSelectProduct(product);
            }}
            aria-label={`${isAr ? 'عرض تفاصيل' : 'Voir la fiche de'} ${displayTitle}`}
            title={displayTitle}
          >
            {displayTitle}
          </button>
        </h4>

        {/* Clean Specs Row: Weight & Purity/Titration */}
        <div className="web-card-specs-row">
          {weightFormatted && (
            <span className="web-spec-chip is-weight">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3v18" />
                <path d="M5 7h14" />
                <path d="M3 14l2-7 2 7a2 2 0 0 1-4 0z" />
                <path d="M17 14l2-7 2 7a2 2 0 0 1-4 0z" />
              </svg>
              <strong>{weightFormatted} {isAr ? 'غ' : 'g'}</strong>
            </span>
          )}
          <span className="web-spec-chip is-purity">
            {purityLabel}
          </span>
        </div>

        {/* Hero Price Row + Price Per Gram */}
        <div className="web-card-price-block">
          <div className="web-card-price-main">
            <span className="web-price-value">{formattedPrice}</span>
            <span className="web-price-currency">{isAr ? 'د.م.' : 'MAD'}</span>
            {discountPercent > 0 && product.ancien_prix && !isSold && (
              <span className="web-price-old">
                {product.ancien_prix.toLocaleString('fr-FR')}
              </span>
            )}
          </div>

          {prixGramme && (
            <span className="web-price-per-gram-pill" title={isAr ? 'سعر الغرام (درهم / غ)' : 'Prix au gramme (DH/g)'}>
              {prixGramme.toLocaleString('fr-FR')} {isAr ? 'د.م/غ' : 'DH/g'}
            </span>
          )}
        </div>

        {/* Boutique Footer: City, Seller, Time & WhatsApp Action */}
        <div className="web-card-footer">
          <div className="web-card-meta-col">
            <div className="web-card-location-line">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span className="web-card-city-name">{cityDisplay}</span>
              {timeDisplay && (
                <>
                  <span className="web-meta-dot">•</span>
                  <span className="web-card-time">{timeDisplay}</span>
                </>
              )}
            </div>
            <span className="web-card-seller-name" title={product.vendeur_nom || ''}>
              {product.vendeur_nom || (isAr ? 'صائغ موثق' : 'Vendeur Vérifié')}
            </span>
          </div>

          {!isSold && (
            <button
              type="button"
              className={`web-card-whatsapp-btn ${hasValidPhone ? 'is-active' : 'is-disabled'}`}
              onClick={handleWhatsAppClick}
              disabled={!hasValidPhone}
              title={hasValidPhone ? (isAr ? 'تواصل مع البائع عبر واتساب' : 'Contacter le vendeur sur WhatsApp') : (isAr ? 'رقم غير متوفر' : 'Numéro indisponible')}
              aria-label="WhatsApp"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.03 14.69 2 12.04 2ZM12.04 20.15C10.56 20.15 9.11 19.76 7.85 19L7.55 18.83L4.43 19.65L5.26 16.61L5.07 16.3C4.24 14.98 3.81 13.47 3.81 11.91C3.81 7.37 7.5 3.68 12.04 3.68C14.25 3.68 16.31 4.54 17.87 6.1C19.42 7.66 20.28 9.72 20.28 11.92C20.28 16.46 16.58 20.15 12.04 20.15ZM16.55 14.39C16.3 14.27 15.08 13.67 14.86 13.59C14.63 13.5 14.47 13.46 14.3 13.71C14.14 13.96 13.67 14.51 13.53 14.67C13.38 14.84 13.24 14.86 12.99 14.73C12.74 14.61 11.94 14.35 11 13.51C10.26 12.85 9.77 12.04 9.63 11.79C9.48 11.54 9.61 11.41 9.74 11.28C9.85 11.17 9.99 11 10.11 10.86C10.24 10.72 10.28 10.61 10.36 10.45C10.45 10.28 10.4 10.14 10.34 10.02C10.28 9.9 9.81 8.74 9.61 8.27C9.42 7.81 9.22 7.87 9.08 7.86C8.94 7.86 8.78 7.85 8.61 7.85C8.45 7.85 8.18 7.91 7.96 8.16C7.73 8.4 7.1 8.99 7.1 10.19C7.1 11.39 7.98 12.55 8.1 12.71C8.22 12.87 9.82 15.35 12.28 16.41C12.86 16.66 13.32 16.82 13.67 16.93C14.26 17.12 14.79 17.09 15.22 17.03C15.7 16.96 16.69 16.43 16.9 15.85C17.1 15.27 17.1 14.77 17.04 14.67C16.98 14.56 16.81 14.51 16.55 14.39Z" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
