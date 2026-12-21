/* Birim listesi — tek kaynak. index.html ve ajanda.html bu dosyayı yükler.
   Birim eklemek/adını değiştirmek için yalnızca bu dosya düzenlenir.
   Mesai birimleri = BIRIMLER - NOBET. */
const BIRIMLER=['Bilgi Sistemleri Birimi','Personel Birimi','Kalite Birimi','Eğitim Birimi','Disiplin Birimi','Teknik Birim','Depo Birimi','Tıbbi Cihaz Birimi','Ayniyat Birimi','Ambulans Bakım Birimi','Arşiv Birimi','SKKM Birimi','SAKOM Birimi'];
const NOBET=['SAKOM Birimi','Teknik Birim'];
const MESAI=BIRIMLER.filter(b=>!NOBET.includes(b));
const SKM='SKKM Birimi';
