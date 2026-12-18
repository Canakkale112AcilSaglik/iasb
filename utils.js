/* IASB - Ortak Yardımcı Fonksiyonlar
   Kullanım: <script src="utils.js"></script> → window.IASB_UTILS hazır
   Bağımlılık: config.js (IASB_CONFIG) */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);

  // HTML escape (XSS koruması)
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  // Türkçe karakterleri sadeleştir (e-posta, slug için)
  const TR_MAP = {
    'İ': 'i', 'I': 'i', 'ı': 'i', 'Ç': 'c', 'ç': 'c',
    'Ğ': 'g', 'ğ': 'g', 'Ö': 'o', 'ö': 'o', 'Ş': 's', 'ş': 's',
    'Ü': 'u', 'ü': 'u'
  };
  const sade = (s) => String(s ?? '').replace(/[İIıÇçĞğÖöŞşÜü]/g, c => TR_MAP[c]).toLowerCase();

  // E-posta formatı (giriş için)
  const kimlik = (ad) => sade(ad.trim()).replace(/\s+/g, '.') + '@' + (window.IASB_CONFIG?.DOMAIN || 'ajanda.example.com');

  // Tarih formatları
  const iso = (d) => {
    if (!d) return '';
    const dt = d instanceof Date ? d : new Date(d);
    return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
  };
  const parseISO = (s) => {
    const [y, m, d] = String(s).split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  const fmt = (s) => String(s).split('-').reverse().join('.');

  // Toast bildirimi
  let toastTimer = null;
  const toast = (mesaj, sure = 4000) => {
    const el = $('toast');
    if (!el) return;
    el.textContent = mesaj;
    el.classList.remove('hide');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hide'), sure);
  };

  // Bugün / hafta başlangıcı
  const bugun = () => new Date();
  const haftaBaslangic = (d = new Date()) => {
    const dt = new Date(d);
    dt.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // Pazartesi
    return dt;
  };

  // Query string yardımcısı
  const qs = (key) => new URLSearchParams(location.search).get(key);

  // Yetki yardımcıları (client-side mirror - RLS değil, UI için)
  const isMgr = (p) => p && ['admin', 'baskekim'].includes(p.rol);
  const myBirimler = (p) => (p?.birimler || []).filter(b => b !== 'SKKM Birimi');
  const skkmYetkili = (p) => p && (p.rol === 'admin' || (p.rol === 'birim_kullanicisi' && (p.birimler || []).includes('SKKM Birimi')));

  // AJANDA: Hangi sekmeleri görebilir?
  const tabsOf = (p) => {
    if (!p) return [];
    if (p.rol !== 'birim_kullanicisi') return window.IASB_CONFIG?.TABLAR[p.rol] || [];
    const m = (p.birimler || []).some(b => window.IASB_CONFIG?.MESAI?.includes(b));
    const n = (p.birimler || []).some(b => window.IASB_CONFIG?.NOBET?.includes(b) || b === window.IASB_CONFIG?.SKM);
    return ['bashekim', ...(m || !n ? ['birim'] : []), ...(n ? ['nobet'] : []), 'kisisel'];
  };

  // AJANDA: Yazma yetkisi (UI kontrolü)
  const canWrite = (tur, p) => {
    if (!p) return false;
    if (tur === 'bashekim') return isMgr(p);
    if (tur === 'birim') return isMgr(p) || myBirimler(p).some(b => window.IASB_CONFIG?.MESAI?.includes(b));
    if (tur === 'nobet') return isMgr(p) || skkmYetkili(p) || myBirimler(p).some(b => window.IASB_CONFIG?.NOBET?.includes(b));
    return true; // kisisel
  };

  // AJANDA: Hangi birimler seçilebilir?
  const birimSecenek = (tur, p) => {
    if (!p) return [];
    if (tur === 'nobet') {
      const arr = [];
      if (skkmYetkili(p)) arr.push('SKKM Birimi');
      if (isMgr(p)) arr.push(...window.IASB_CONFIG?.NOBET || []);
      else arr.push(...myBirimler(p).filter(b => window.IASB_CONFIG?.NOBET?.includes(b)));
      return arr;
    }
    return isMgr(p) ? (window.IASB_CONFIG?.MESAI || []) : myBirimler(p).filter(b => window.IASB_CONFIG?.MESAI?.includes(b));
  };

  // AJANDA: Kayıt hangi sekmede? (koordinasyon → nobet)
  const tabOf = (tur) => tur === 'koordinasyon' ? 'nobet' : tur;

  // AJANDA: Kullanıcı bu kaydı görebilir mi? (UI filtresi)
  const ilgiliKayit = (e, p) => {
    if (!p) return false;
    const hedef = e.tur === 'koordinasyon' ? ['SKKM Birimi'] : (e.hedef_birimler || []);
    return !['birim', 'nobet'].includes(e.tur) || e.ekleyen === p.id || isMgr(p) || hedef.some(b => (p.birimler || []).includes(b));
  };

  // Ortak modülü dışa aç
  window.IASB_UTILS = {
    $,
    esc,
    sade,
    kimlik,
    iso,
    parseISO,
    fmt,
    toast,
    bugun,
    haftaBaslangic,
    qs,
    isMgr,
    myBirimler,
    skkmYetkili,
    tabsOf,
    canWrite,
    birimSecenek,
    tabOf,
    ilgiliKayit
  };
})();