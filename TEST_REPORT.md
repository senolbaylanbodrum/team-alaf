# TEAM ALAF — Test Raporu ve Gerçek Proje Durumu

Tarih: 14 Aralık 2026 · Sürüm: 2.0.0 · Hazırlayan: Claude (Claude Code)

Kural: **Test edilmeyen hiçbir şeye “çalışıyor” denmez.** Aşağıda her madde ya *otomatik testle doğrulandı*, ya da *doğrulanmadı* olarak işaretlidir.

## 1) Özet

| Kontrol | Sonuç |
|---|---|
| `npm install` | ✅ başarılı |
| `npx tsc --noEmit` (strict) | ✅ 0 hata |
| `npx next build` | ✅ başarılı (ortam değişkenleri olmadan da, sahte Supabase adresiyle de derlendi) |
| Birim testleri (`vitest`) | ✅ **68/68** (besin tahmincisi 28, istatistik/taslak/tarih 24, AI girdi temizleme 16) |
| Veritabanı + RLS testleri (`test:sql`, gerçek PostgreSQL 16) | ✅ **65/65** |
| Tarayıcı uçtan uca (`test:e2e`, Chromium, **taklit Supabase**) | ✅ **38/38** (konsol/sayfa hatası: 0) |
| İstemci paketinde gizli anahtar taraması | ✅ `service_role`, `GEMINI_API_KEY`, Google anahtar biçimi bulunmadı |

**Önemli sınır:** Uygulama bu ortamda **gerçek bir Supabase projesine hiç bağlanmadı** (internet erişimi/hesap yok). E2E testleri, aynı `schema.sql`’i çalıştıran gerçek bir PostgreSQL’in önüne konan küçük bir GoTrue/PostgREST taklidiyle (`tests/e2e/fake-supabase.cjs`) yapıldı. RLS, tetikleyiciler ve RPC’ler bu yüzden **gerçekten** çalıştı; ama Supabase’in kendi servisleri (aşağıda “Doğrulanmadı”) denenmedi.

## 2) Otomatik testle doğrulananlar

**Hesap / oturum (E2E):** kayıt → gerçek `auth.users` + `profiles` + `user_settings` satırı (varsayılan gizlilik doğru); kısa şifre reddi; aynı e-posta ikinci kayıt reddi; kullanıcı adı müsaitlik denetimi; yanlış şifrede Türkçe hata; şifre sıfırlama isteğinin sunucuya iletilmesi; geçersiz `/auth/reset` bağlantısında güvenli mesaj; çıkış → giriş sonrası verinin buluttan geri gelmesi; ikinci cihazda (telefon görünümü) aynı hesapla aynı veri; **hesap silme** (auth.users, profil, üyelikler gerçekten yok; yeniden giriş mümkün değil; “SIL” yazmadan buton kapalı).

**Beslenme:** “Bir avuç fındık yedim” → 28 g ≈ 176 kcal (eski sürümde her öğün sabit 350 kcal dönüyordu); “kesin ölçüm değildir” uyarısı görünür; düzenlenmiş değer veritabanına `is_estimated=true` olarak yazılır; tanınmayan yemek için değer uydurulmaz; su takibi → `daily_logs`.

**Antrenman:** kütüphane arama/süzgeç; set ekleme, set işaretleyince dinlenme sayacı; kayıt → veritabanında hacim (600 kg) ve set sayısı sunucuda hesaplanır; geçmiş, PR tablosu, grafikler; yarım kalan taslak sayfa yenilenince IndexedDB’den geri gelir; program oluşturma/hazır programlar.

**Çevrimdışı / çoklu cihaz:** çevrimdışıyken girilen öğün buluta yazılmaz, “Çevrimdışı” göstergesi çıkar; çevrimiçi olunca otomatik eşitlenir; telefonda eklenen kayıt masaüstünde görünür; çevrimdışıyken sayfa kabuğu servis çalışanıyla açılır.

**Sosyal (iki gerçek kullanıcı, iki ayrı tarayıcı oturumu):** kullanıcı adıyla arama → istek → karşı taraf kabul → arkadaş listesi; birebir sohbet (≤ 6 sn yoklama ile karşı tarafta görünür, mesajdaki HTML kaçırılır); grup oluşturma, davet koduyla katılma; engelleme sonrası mesaj gönderilemez; şikâyet kaydı; **gizlilik:** arkadaş, diğerinin ham beslenme/antrenman/günlük/program/ayar satırlarına REST ile erişemez; arkadaşlık tablosuna doğrudan “accepted” insert reddedilir; “özetimi arkadaşlar görsün” kapatılınca sayılar görünmez.

**SQL/RLS (65 test):** şema iki kez çalıştırılabilir; tüm tablolarda RLS açık; kullanıcıya göre veri yalıtımı; arkadaşlık akışı (kendi isteğini kabul edememe); gizlilik anahtarları; grup sıralaması (opt-in); mesaj kuralları ve dakikada 30 mesaj sınırı; engel/şikâyet; AI günlük kota; hesap silme zinciri; anon rolü reddi.

**Güvenlik:** XSS denemesi (profil açıklaması, sohbet) çalışmadı; `/api/ai` oturumsuz → 401, yanlış `Origin` → 403, anahtar yokken dürüst hata; `/api/account/delete` oturumsuz/yanlış origin reddi; güvenlik başlıkları (HSTS, X-Frame-Options, nosniff, Permissions-Policy).

**Görünüm:** 6 bölüm × (390 px telefon, 1366 px masaüstü) yatay taşma yok; açık/koyu tema yenilemede kalır; manifest + ikonlar + servis çalışanı. Ekran görüntüleri: `docs/screenshots/`.

## 3) DOĞRULANMADI (gerçek ortamda ilk kurulumda sizin denemeniz gerekenler)

1. **Gerçek Supabase projesi:** gerçek GoTrue/PostgREST/Storage/Realtime ile hiç konuşulmadı. Taklit, PostgREST’in yalnızca uygulamanın kullandığı altkümesini destekler; gerçek servisle küçük farklar çıkabilir.
2. **E-posta gönderimi:** doğrulama ve şifre sıfırlama e-postalarının gelmesi, bağlantıdaki `?code=` değişimi (`/auth/callback` PKCE) ve ardından `/auth/reset` ile yeni şifre belirleme **uçtan uca denenmedi** (yalnızca isteğin gönderilmesi ve geçersiz bağlantı davranışı test edildi). “E-posta doğrulanmadan giriş” hata yolu kodda var, E2E’de çalıştırılmadı.
3. **Google OAuth:** kod yazıldı; Google/Supabase ayarı olmadan çalıştırılamadı.
4. **Realtime (WebSocket):** abonelik kodu var, taklitte yok; yalnızca 6 sn’lik **yoklama yedeği** test edildi. Gerçek zamanlı anlık teslim doğrulanmadı.
5. **Profil fotoğrafı yükleme (Storage):** tarayıcıda küçültme + yükleme kodu yazıldı; depolama politikaları SQL testinde taklit tablolarla olduğundan gerçek Storage ile **denenmedi**. Hesap silmede fotoğraf temizliği “en iyi çaba”dır (başarısız olursa hesap yine silinir, hata sunucu günlüğüne yazılır).
6. **Gemini:** gerçek API çağrısı yapılmadı (anahtar yok). Yalnızca girdi temizleme birim testleri, kota/yetki ve anahtar-yok yolu test edildi. Yanıt kalitesi/JSON biçimi gerçek modelle denenmedi.
7. **Vercel dağıtımı** yapılmadı; `next build` yerelde geçti.
8. **Tarayıcı/cihaz kapsamı:** yalnızca Chromium (masaüstü + mobil emülasyon). Safari/iOS PWA kurulumu, Firefox, gerçek telefon denenmedi.
9. Erişilebilirlik denetimi (ekran okuyucu, Lighthouse), yük/performans testi, bağımsız güvenlik denetimi (pentest) **yapılmadı**.

## 4) Bilinen eksikler / tasarım kararları (saklamadan)

* Giriş yalnızca **e-posta** ile (kullanıcı adıyla giriş e-posta adreslerini sızdıracağı için bilinçli olarak yapılmadı).
* Sosyal işlemleri (arkadaşlık, grup, sohbet, engel) **çevrimdışı çalışmaz** — internet gerekir (spor/beslenme/günlük kayıtları çevrimdışı çalışır).
* Profil (kullanıcı adı/fotoğraf) düzenlemesi çevrimdışı kuyruğa alınmaz; anında benzersizlik hatası verebilmek için doğrudan yazılır.
* Beslenme tahmincisi 137 besinlik yerel tablodur; yaygın Türk yemeklerini kapsar ama her yemeği bilmez. Bilinmeyeni sessizce tahmin etmez, “tanınmadı” der; isterseniz Gemini ile tahmin edilir. **Hiçbir değer kesin ölçüm değildir.**
* Egzersiz kütüphanesinde 35 hareket var (arama, kas grubu, açıklama, güvenlik notu); egzersiz görselleri/animasyonları yok.
* “Aylık AI raporu” sunucuda önbelleğe alınır; PDF/Excel dışa aktarım yok (JSON dışa aktarım var).
* **Uçtan uca şifreleme yok** (arayüzde de belirtilir).
* Eski HTML’deki bazı küçük öğeler (ör. dekoratif animasyonlar, yerel “rozet” sistemi) taşınmadı.

## 5) Eski projede bulunan ve düzeltilen kusurlar

1. **Sahte kimlik doğrulama:** eski HTML’de şifre tarayıcıda SHA-256’lanıp yerelde saklanıyordu; yeni zip’teki “yerel hesap modu” da aynıydı. Kaldırıldı; yalnızca Supabase Auth.
2. **Besin tahmincisi hiç çalışmıyordu:** şablon dizgisindeki `\b` “geri-silme karakteri” olduğundan hiçbir yemek eşleşmiyor, her öğün 350 kcal dönüyordu. Sözcük tabanlı, Türkçe harf/ek duyarlı yeni tahminci + 28 test.
3. **Tarih hatası:** `toISOString()` UTC verdiği için Türkiye’de gece 00:00–03:00 arası kayıtlar “dün”e yazılıyordu. Yerel tarih yardımcıları.
4. **`/api/ai` oturumsuz ve sınırsızdı**; eski HTML API anahtarını tarayıcıda saklıyordu. Artık sunucu tarafı, oturum + Origin denetimi + günlük kota + girdi temizleme.
5. **RLS açıkları:** arkadaşlık isteğini isteği atan kişi kendisi kabul edebiliyordu; DM için arkadaşlık gerekmiyordu; profiller kilo/yaş gibi alanları tüm giriş yapmışlara açıyordu. Hepsi RPC + özet fonksiyonları ile yeniden tasarlandı.
6. **Sosyal bölüm yalnızca arayüzdü** (`peer-<ad>` sahte kimlikler, şikâyet sadece bildirim gösteriyordu). Gerçek tablolar, RPC’ler, sohbet, engel ve şikâyet.
7. **Hesap silme eksikti:** servis anahtarı yoksa yalnızca profil satırı siliniyordu. Artık `delete_my_account()` ile `auth.users` silinir (CASCADE); servis anahtarına gerek yok.
8. **Şifreleme iddiası:** eski arayüz “şifreli saklama” diyordu; gerçekte yoktu. Dürüst gizlilik notu.
9. Zip’te eksik olanlar: `tsconfig`, `postcss`, `.gitignore`, sosyal backend, şema parçaları; hepsi tamamlandı.

## 6) Testleri yeniden çalıştırma

```bash
npm install
npm run typecheck && npm test && npm run test:sql
npm run test:e2e        # Playwright + Chromium + PostgreSQL 16 ikilileri gerekir
```
