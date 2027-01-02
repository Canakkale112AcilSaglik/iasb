/* yetki.js — Kim hangi birim sayfasını görebilir? (rol + birim kuralları TEK yerde)
   ortak.js bu dosyayı kullanır; sayfalarda ortak.js'ten ÖNCE yüklenir:
     <script src="ortaklar/yetki.js?v=1"></script>
   Yeni birim eklemek / yetkiyi değiştirmek için sadece bu dosya düzenlenir. */
(function(){
  const BK=s=>String(s||'').trim().toLocaleUpperCase('tr-TR');
  const birimde=(p,...l)=>Array.isArray(p.birimler)&&p.birimler.some(b=>l.includes(BK(b)));
  const YETKI={
    // ekip hesapları (rol 'ekipler'): Ana Sayfa, Genel Bilgiler ve Yardım/Bildirim açık; Ajanda ve Bülten kapalı
    ajanda:p=>p.rol!=='ekipler',
    // Bülten: ekip hesapları ve SKKM nöbet hesabı (rol 'skkm') göremez
    bulten:p=>p.rol!=='ekipler'&&p.rol!=='skkm',
    ekip:p=>p.rol==='admin'||p.rol==='ekipler',
    ambulans:p=>p.rol==='admin'||birimde(p,'AMBULANS BAKIM BİRİMİ','TEKNİK BİRİM'),
    asos:p=>p.rol==='admin',
    ayniyat:p=>p.rol==='admin'||birimde(p,'AYNİYAT BİRİMİ'),
    bilgi_sistemleri:p=>p.rol==='admin'||birimde(p,'BİLGİ SİSTEMLERİ BİRİMİ'),
    depo:p=>p.rol==='admin'||birimde(p,'DEPO BİRİMİ'),
    disiplin:p=>p.rol==='admin'||birimde(p,'DİSİPLİN BİRİMİ'),
    egitim:p=>p.rol==='admin'||birimde(p,'EĞİTİM BİRİMİ'),
    kalite:p=>p.rol==='admin'||birimde(p,'KALİTE BİRİMİ'),
    personel:p=>p.rol==='admin'||birimde(p,'PERSONEL BİRİMİ'),
    tibbi_cihaz:p=>p.rol==='admin'||birimde(p,'TIBBİ CİHAZ BİRİMİ'),
    arsiv:p=>p.rol==='admin'||birimde(p,'ARŞİV BİRİMİ'),
    // SKKM (skkm.html, SKKM nöbet hesabının ekranı): rol 'skkm' ve yönetici; menüde Birimler altında durur
    skkm:p=>p.rol==='skkm'||p.rol==='admin',
    // SKKM Birimi sayfası (skkmbirim.html): SKKM Birimi üyeleri ve yönetici
    skkmbirim:p=>p.rol==='admin'||birimde(p,'SKKM BİRİMİ'),
    sakom:p=>p.rol==='admin'||birimde(p,'SAKOM BİRİMİ'),
    // Teknik Birim sayfası (teknikbirim.html; araç takip menüsü burada): Teknik Birim üyeleri ve yönetici
    teknikbirim:p=>p.rol==='admin'||birimde(p,'TEKNİK BİRİM')
  };
  const BIRIM_KEYS=['ambulans','ayniyat','bilgi_sistemleri','depo','disiplin','egitim','ekip','kalite','personel','teknikbirim','tibbi_cihaz','arsiv','skkm','skkmbirim','sakom'];
  window.Yetki={BK:BK,birimde:birimde,YETKI:YETKI,BIRIM_KEYS:BIRIM_KEYS};
})();
