TESLİM DOSYALARI – Trafik Durumu Sınıflandırması (Proje Raporu)
================================================================

1. Dosyalar
-----------
Proje_Raporu.docx  Ana teslim: Türkçe proje raporu (MS Word, A4, 15 sayfa; kapak ve kaynaklar dâhil).
Proje_Raporu.pdf   Görsel kontrol için PDF kopyası (Word ile dışa aktarılmıştır). Yer tutucular
                   doldurulduktan sonra yeniden dışa aktarılmalıdır.
Proje_Kodlari.zip  Uygulama eki: GitHub deposunun origin/main dalının en son birleştirilmiş
                   sürümünden (commit ec8133f, 1 Aralık 2026) hazırlanan kaynak kodu:
                   src/, configs/, notebooks/, tests/, reports/ (metrics.csv, ayarlama tabloları,
                   şekiller), .github/ (CI), README.md, TASKS.md, CONTRIBUTING.md, data/README.md,
                   requirements.txt.
                   Hariç tutulanlar: ham veri (data/raw, ~320 MB; Kaggle'dan indirilmeli),
                   .venv, __pycache__, eğitilmiş modeller (models/), .git, sunum dosyaları.
                   Gizli anahtar, token veya parola taraması yapılmış; bulunmamıştır.

2. İçindekiler tablosunun güncellenmesi
--------------------------------------
İçindekiler, Word başlık stilleriyle (Başlık 1 / Başlık 2) oluşturulmuş bir alandır ve teslim
anında güncel durumdadır. Kapaktaki yer tutucular doldurulduktan veya metin değiştirildikten sonra:
  - İçindekiler tablosuna tıklayın > "Tabloyu Güncelleştir" > "Tüm tabloyu güncelleştir", veya
  - Ctrl+A ardından F9 (tüm alanları, sayfa numaralarını da günceller).
Altbilgideki "Sayfa X / Y" alanları otomatik güncellenir.

3. Doldurulması gereken yer tutucular (sizin girmeniz gerekir)
---------------------------------------------------------------
Depoda bu bilgiler bulunmadığı için TAHMİN EDİLMEMİŞ, yer tutucu bırakılmıştır:
  - [Grup Adı]                    -> kapak sayfası VE her sayfanın üstbilgisi (Ekle > Üstbilgi > Düzenle)
  - [E-posta gönderim tarihi]     -> kapak sayfası VE üstbilgi ("Teslim tarihi: ...")
  - [Öğrenci numarası eklenecek]  -> dört üyenin tamamı için (kapak tablosu)
  - [E-posta adresi eklenecek]    -> Hakan Cihan, Cemal Faruk Tuğrul, Mesut Kaan
  - [Üniversite, fakülte ve ders bilgisi eklenecek] -> kapak sayfasının üstü (istenmiyorsa silinebilir)
Kontrol edilmesi önerilenler:
  - Üye adları TASKS.md ve Git geçmişinden alınmıştır. "Mesut Kaan" tam ad mıdır (soyadı eksik olabilir)?
  - Hamzeh Alrifai için hamzeh.alrifai@ogr.iu.edu.tr yazılmıştır; doğruluğunu teyit edin.

4. Doğrulanan bilgiler
----------------------
  - Veri ve bölme: load_traffic/time_split (origin/main kodu) ham veriden yeniden çalıştırıldı:
    520.802 satır; eğitim/doğrulama/test 364.528 / 52.057 / 104.177; sınıf payları ve dönemler
    Tablo 3'teki gibidir; model girdisi 74 sütun.
  - Persistence (resmî PersistenceClassifier) testte 0,7794 doğruluk / 0,7498 makro-F1 olarak
    yeniden hesaplandı (metrics.csv ile aynı). Şekil 2 eğitim bölümünden yeniden hesaplandı
    (%78,3; defter 02 ile tutarlı).
  - Tüm model sonuçları reports/results/metrics.csv (resmî koşu, commit 8324b82) ile birebir aynıdır.
  - Hiperparametreler src/models.py'den alınmıştır. 18 birim testinin tamamı geçmektedir.
  - Defterlerdeki çıktı hücreleri temizlenmiş (stripped) olduğundan, doğrulama düzeyindeki ek
    bulgular (ör. geçiş saati doğrulukları, öznitelik önemi) defterlerin yazılı bulgular bölümlerinden
    alınmış ve raporda "doğrulama" olarak etiketlenmiştir.
  - Kaynakçadaki 23 akademik kaynağın tamamı Crossref/OpenAlex/NeurIPS/JMLR kayıtlarıyla doğrulanmış,
    APA 6 biçiminde yazılmıştır; metindeki her atıf kaynakçada, kaynakçadaki her eser metinde yer alır. Veri seti kaynağının yayın yılı Kaggle'da belirtilmediğinden "t.y." kullanılmıştır.

5. Bilinen sınırlılıklar / eksik bilgiler
-----------------------------------------
  - Zaman çizelgesi: TASKS.md'deki üç haftalık plana takvim tarihi verilmemiştir; Git geçmişi tüm
    çalışmanın 29 Kasım – 1 Aralık 2026 arasında depoya aktarıldığını göstermektedir. Gantt şeması
    (Şekil 1) gerçek iş sürelerini değil, Git'te doğrulanabilen teslim aralıklarını gösterir.
  - Defter 08'deki "gecikme öznitelikleri ile / olmadan" artırma modeli karşılaştırmasının sayısal
    çıktısı depoda kayıtlı değildir; raporda bu açıkça belirtilmiştir.
  - Resmî koşunun donanımı ve tam kütüphane sürümleri kayıtlı değildir (eğitim süreleri göreli).
  - Test kümesinde geçiş saatlerine göre ayrıştırılmış sonuç ve test için güven aralığı yoktur.
  - Şekil 3'teki karışıklık matrisleri resmî koşunun özgün (İngilizce etiketli) görselleridir.
  - Sayfa sınırına uymak için kaynakça satır aralığı 1,15 ve tablo/altyazı yazı tipi 9–11 pt'dir;
    gövde metni şartnameye uygun olarak Arial 12 pt, iki yana yaslı ve 1,5 satır aralıklıdır.
  - Rapor Word'ün başka bir sürümünde açılırsa sayfa akışı az da olsa değişebilir; teslimden önce
    İçindekiler'i güncelleyip sayfa sayısını (15) kontrol edin.
