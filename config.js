/* IASB - Merkezi Konfigürasyon
   Kullanım: <script src="config.js"></script> → window.IASB_CONFIG hazır */
(function () {
  'use strict';

  const BIRIMLER = [
    'Bilgi Sistemleri Birimi',
    'Personel Birimi',
    'Kalite Birimi',
    'Eğitim Birimi',
    'Disiplin Birimi',
    'Teknik Birim',
    'Depo Birimi',
    'Tıbbi Cihaz Birimi',
    'Ayniyat Birimi',
    'Ambulans Bakım Birimi',
    'Arşiv Birimi',
    'SKKM Birimi',
    'SAKOM Birimi'
  ];

  const NOBET = ['SAKOM Birimi', 'Teknik Birim'];
  const MESAI = BIRIMLER.filter(b => !NOBET.includes(b));
  const SKM = 'SKKM Birimi';

  const TUR_AD = {
    bashekim: 'Başhekim Planlama',
    birim: 'Birim Planlama (Mesai)',
    nobet: 'Birim Planlama (Nöbet)',
    kisisel: 'Kişisel Planlama',
    koordinasyon: 'SKKM'
  };

  const ROL_AD = {
    admin: 'Yönetici',
    baskekim: 'Başhekim',
    birim_kullanicisi: 'Birim kullanıcısı',
    skkm: 'SKKM (ortak hesap)'
  };

  const GENEL_AJANDA_TURLERI = ['bashekim', 'birim', 'nobet', 'kisisel'];

  const TABLAR = {
    admin: GENEL_AJANDA_TURLERI,
    baskekim: GENEL_AJANDA_TURLERI,
    skkm: ['nobet']
  };

  const THEME = {
    c: '#1e2f4f',   // primary
    d: '#14213b',   // primary dark
    l: '#e8edf5',   // light accent
    accent: '#2a78d6',
    ok: '#008300',
    warn: '#eda100',
    danger: '#e34948'
  };

  window.IASB_CONFIG = {
    SB_URL: 'https://adylgqlzumwnzgehqjwf.supabase.co',
    SB_KEY: 'sb_publishable_6FJPyl7rxOdLsjhqEWM4hA_6Ez9g2i4',
    DOMAIN: 'ajanda.example.com',
    BIRIMLER,
    NOBET,
    MESAI,
    SKM,
    TUR_AD,
    ROL_AD,
    GENEL_AJANDA_TURLERI,
    TABLAR,
    THEME,
    normBirim: (b) => String(b || '').trim().toLocaleUpperCase('tr-TR'),
    birimEslesir: (kullaniciBirimleri, hedefBirimler) => {
      if (!Array.isArray(kullaniciBirimleri) || !Array.isArray(hedefBirimler)) return false;
      const ku = kullaniciBirimleri.map(window.IASB_CONFIG.normBirim);
      const hb = hedefBirimler.map(window.IASB_CONFIG.normBirim);
      return hb.some(x => ku.includes(x));
    }
  };

  if (window.supabase) {
    window.IASB_DB = window.supabase.createClient(
      window.IASB_CONFIG.SB_URL,
      window.IASB_CONFIG.SB_KEY
    );
  } else {
    console.warn('[config.js] window.supabase henüz yüklenmedi. IASB_DB sonra atanacak.');
  }
})();