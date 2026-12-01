import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { API_URL } from '../../config/api';

// Crisp stacked 3D silver bullion bars SVG matching the dark ticker mockup
function SilverBullionStackIcon() {
  return (
    <svg width="34" height="28" viewBox="0 0 42 34" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className="souq-metal-graphic">
      <defs>
        <linearGradient id="agTop" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="50%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
        <linearGradient id="agSide" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
      </defs>
      {/* Back top bar */}
      <polygon points="15,4 27,4 29,12 13,12" fill="url(#agTop)" stroke="#64748B" strokeWidth="0.6" />
      <polygon points="13,12 29,12 28,16 14,16" fill="url(#agSide)" />
      {/* Bottom left bar */}
      <polygon points="4,15 17,15 20,25 1,25" fill="url(#agTop)" stroke="#64748B" strokeWidth="0.6" />
      <polygon points="1,25 20,25 19,30 2,30" fill="url(#agSide)" />
      {/* Bottom right bar */}
      <polygon points="22,15 35,15 39,25 20,25" fill="url(#agTop)" stroke="#64748B" strokeWidth="0.6" />
      <polygon points="20,25 39,25 38,30 21,30" fill="url(#agSide)" />
      {/* Center highlight bar */}
      <polygon points="14,11 28,11 31,21 11,21" fill="url(#agTop)" stroke="#94A3B8" strokeWidth="0.65" />
      <polygon points="11,21 31,21 30,26 12,26" fill="url(#agSide)" />
    </svg>
  );
}

export default function MobileGoldBanner({ onOpenHistoryModal }) {
  const { lang, isRtl } = useLanguage();
  const isAr = lang === 'ar';

  const [rateInfo, setRateInfo] = useState({
    loading: true,
    price18k: null,
    priceSilver: null,
    lastUpdated: null
  });

  useEffect(() => {
    let active = true;
    const fetchRates = () => {
      fetch(`${API_URL}/gold-rates`)
        .then(res => res.json())
        .then(data => {
          if (!active || !data?.success) return;
          setRateInfo({
            loading: false,
            price18k: data.currentPrice18k ?? null,
            priceSilver: data.currentPriceSilver ?? null,
            lastUpdated: data.lastUpdated || null
          });
        })
        .catch(() => {
          if (active) setRateInfo(prev => ({ ...prev, loading: false }));
        });
    };
    fetchRates();
    const interval = setInterval(fetchRates, 30000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const formatTimestamp = (raw) => {
    const d = raw ? new Date(String(raw).replace(' ', 'T')) : new Date();
    const valid = !Number.isNaN(d.getTime()) ? d : new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(valid.getDate())}/${pad(valid.getMonth() + 1)}/${valid.getFullYear()} ${pad(valid.getHours())}:${pad(valid.getMinutes())}`;
  };

  const goldPriceDisplay = rateInfo.loading
    ? '…'
    : (rateInfo.price18k !== null && rateInfo.price18k !== undefined ? Math.round(Number(rateInfo.price18k)) : '—');

  const silverPriceDisplay = rateInfo.loading
    ? '…'
    : (rateInfo.priceSilver !== null && rateInfo.priceSilver !== undefined ? Number(rateInfo.priceSilver).toFixed(2) : '—');

  return (
    <section
      className="mobile-souq-metals-banner"
      dir={isRtl ? 'rtl' : 'ltr'}
      aria-label={isAr ? 'أسعار الذهب والفضة المباشرة' : "Cours en direct de l'Or 18K et de l'Argent 1000"}
      onClick={() => onOpenHistoryModal && onOpenHistoryModal('gold')}
      role="button"
      tabIndex={0}
    >
      {/* 1. Live Status Pill & Timestamp (Start / Right in RTL) */}
      <div className="souq-metals-status-col">
        <span className="souq-live-pill">
          <span className="souq-live-dot" aria-hidden="true" />
          <span>{isAr ? 'مباشر' : 'Direct'}</span>
        </span>
        <span className="souq-live-time" dir="ltr">
          {formatTimestamp(rateInfo.lastUpdated)}
        </span>
      </div>

      {/* 2. Gold 18K Column (Center) */}
      <div
        className="souq-metal-col souq-gold-col"
        onClick={(e) => {
          e.stopPropagation();
          onOpenHistoryModal && onOpenHistoryModal('gold');
        }}
      >
        <div className="souq-metal-info">
          <span className="souq-metal-label gold">
            {isAr ? 'الذهب (750) 18K' : 'Or 18K (750)'}
          </span>
          <div className="souq-metal-price-line">
            <strong className="souq-metal-val gold">{goldPriceDisplay}</strong>
            <span className="souq-metal-unit">{isAr ? 'د.م/غ' : 'DH/g'}</span>
          </div>
        </div>
        <img
          src="/gold-bars-perfect.png"
          alt={isAr ? 'سبائك ذهب 18 قيراط' : "Lingots d'or 18K"}
          className="souq-gold-bars-img"
        />
      </div>

      <span className="souq-metals-divider" aria-hidden="true" />

      {/* 3. Silver 1000 Column (End / Left in RTL) */}
      <div
        className="souq-metal-col souq-silver-col"
        onClick={(e) => {
          e.stopPropagation();
          onOpenHistoryModal && onOpenHistoryModal('silver');
        }}
      >
        <div className="souq-metal-info">
          <span className="souq-metal-label silver">
            {isAr ? 'الفضة (Ag 1000)' : 'Argent (Ag 1000)'}
          </span>
          <div className="souq-metal-price-line">
            <strong className="souq-metal-val silver">{silverPriceDisplay}</strong>
            <span className="souq-metal-unit">{isAr ? 'د.م/غ' : 'DH/g'}</span>
          </div>
        </div>
        <SilverBullionStackIcon />
      </div>
    </section>
  );
}
