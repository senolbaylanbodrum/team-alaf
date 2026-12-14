# TEAM ALAF — Spor · Beslenme · AI Koç · Sosyal (Next.js + Supabase PWA)

Tek bir internet adresinden açılan, **gerçek hesapla** giriş yapılan, telefonda ve bilgisayarda aynı veriyi gösteren,
kayıtları bulutta saklayan, çevrimdışı da çalışan platform.

* **Altyapı:** Next.js 15 (App Router) · React 19 · TypeScript · Tailwind · Supabase (Auth + Postgres + RLS + Storage + Realtime) · Gemini (yalnızca sunucuda)
* **Test durumu ve dürüst eksik listesi:** [`TEST_REPORT.md`](./TEST_REPORT.md) — önce onu okuyun.

---

## 1) Bilgisayarda çalıştırma (5 dakika)

```bash
npm install
cp .env.example .env.local     # sonra içini 2. adımdaki bilgilerle doldurun
npm run dev                    # http://localhost:3000
```

`.env.local` boşsa uygulama açılır ama **Kurulum gerekli** ekranı çıkar (sahte/yerel hesap oluşturulmaz).

## 2) Supabase kurulumu (ücretsiz plan yeterli) — SİZİN yapacağınız adımlar

1. <https://supabase.com> → **New project**. Bir isim ve veritabanı şifresi verin, bölge olarak size yakın olanı (ör. *Frankfurt*) seçin.
2. Proje hazır olunca sol menü **SQL Editor → New query**. Bu projedeki **`supabase/schema.sql`** dosyasının *tamamını* yapıştırıp **Run**’a basın.
   Hata vermemeli ("Success"). Dosya tekrar çalıştırılabilir; güncelleme için aynısını yeniden çalıştırmanız yeterli.
   Bu adım tabloları, güvenlik politikalarını (RLS), fonksiyonları, `avatars` depolama alanını ve gerçek zamanlı yayını kurar.
3. **Project Settings → API** sayfasından iki değeri kopyalayın ve `.env.local` (Vercel’de *Environment Variables*) içine yazın:
   * `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   * `anon` / `publishable` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   * ⚠️ `service_role` anahtarını **hiçbir yere koymayın** — uygulama ona ihtiyaç duymaz.
4. **Authentication → URL Configuration**:
   * *Site URL:* yayın adresiniz (ör. `https://team-alaf.vercel.app`; yerelde `http://localhost:3000`)
   * *Redirect URLs* listesine ekleyin: `https://SIZIN-ADRES/auth/callback`, `http://localhost:3000/auth/callback`
5. **Authentication → Providers → Email:** *Confirm email* açık kalsın (e-posta doğrulama). Şifre sıfırlama bağlantıları da bu e-posta sistemiyle gelir.
   Not: Supabase’in varsayılan e-posta göndericisinin saatlik gönderim sınırı çok düşüktür; gerçek kullanıcılar için
   **Project Settings → Authentication → SMTP** bölümünden kendi SMTP sağlayıcınızı bağlamanız önerilir.

### Google ile giriş (isteğe bağlı)

1. <https://console.cloud.google.com> → proje seçin/oluşturun → **APIs & Services → OAuth consent screen** (External, uygulama adı + e-posta).
2. **Credentials → Create credentials → OAuth client ID → Web application.**
   *Authorized redirect URIs* alanına şunu yazın: `https://PROJE-ID.supabase.co/auth/v1/callback` (Supabase → Providers → Google sayfasında aynen gösterilir).
3. Oluşan **Client ID** ve **Client secret**’ı Supabase → **Authentication → Providers → Google**’a yapıştırıp *Enable* edin.
4. Bitti: giriş ekranındaki “Google ile devam et” düğmesi çalışır. (Kapalıysa düğme Türkçe bir uyarı gösterir.)

### Gemini (AI asistan) — isteğe bağlı

1. <https://aistudio.google.com/app/apikey> → **Create API key** (ücretsiz katman yeterli).
2. Anahtarı `GEMINI_API_KEY` olarak **yalnızca sunucu ortam değişkenine** yazın (başına `NEXT_PUBLIC_` koymayın).
3. İsterseniz `GEMINI_MODEL` (varsayılan `gemini-2.5-flash`) ve `AI_DAILY_LIMIT` (kullanıcı başına günlük istek, varsayılan 20) ayarlayın.

Anahtar yoksa AI düğmeleri dürüst bir hata verir; spor/beslenme/sosyal bölümleri AI olmadan çalışır
(yemek kalorisi tahmini yerel olarak da yapılır).

## 3) Vercel’e yayınlama

1. Projeyi GitHub’a yükleyin (`.env.local` dosyası `.gitignore`’dadır, yüklenmez).
2. <https://vercel.com/new> → deponuzu seçin → Framework otomatik **Next.js** olarak gelir.
3. **Environment Variables** bölümüne `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` ve (varsa) `GEMINI_API_KEY` ekleyin → **Deploy**.
4. Yayın adresini (ör. `https://team-alaf.vercel.app`) 2. adımdaki **Site URL / Redirect URLs** listesine ekleyin (Google girişi için ek bir şey gerekmez).
5. Telefondan adresi açıp tarayıcı menüsünden **Ana ekrana ekle / Uygulamayı yükle** deyin (PWA).

> Not: Hesap silme, AI ve oturum yenileme sunucu tarafı rotalarını kullanır; statik barındırma (ör. yalnızca dosya yükleme) yerine Vercel/Node ortamı gerekir.

## 4) Neler var?

| Bölüm | İçerik |
|---|---|
| **Hesap** | E-posta+şifre kayıt/giriş, Google, şifre sıfırlama, e-posta doğrulama (+yeniden gönder), tekil kullanıcı adı, profil fotoğrafı, çıkış, **gerçek hesap silme** (tüm veri CASCADE ile silinir) |
| **Antrenman** | 35 egzersizlik kütüphane (arama, kas grubu süzgeci, açıklama, güvenlik notu), set/tekrar/kg/dinlenme, dinlenme sayacı, program oluşturucu + hazır programlar, geçmiş, kişisel rekorlar (Epley 1TM tahmini), haftalık/aylık grafikler, hareket bazlı ilerleme, seri/hedef |
| **Beslenme** | Doğal dille öğün (“Bir avuç fındık yedim”), kalori+makro **tahmini** (düzenlenebilir, “kesin ölçüm değildir” uyarılı), öğün kategorileri, su takibi, hedefler, tarih seçici, haftalık/aylık grafik, 14 günlük geçmiş, isteğe bağlı Gemini tahmini |
| **AI** | Beslenme analizi, antrenman önerisi, ilerleme değerlendirmesi, soru-cevap, aylık rapor (önbellekli), egzersiz açıklaması, günlük not değerlendirmesi — kullanıcı başı günlük kota, tıbbi tanı yok |
| **Sosyal** | Kullanıcı adıyla arama, arkadaşlık isteği (kabul/red), arkadaş listesi ve karşılaştırma, gruplar (açık/özel, davet kodu, sıralama), birebir + grup sohbeti (realtime + yoklama yedeği), engelleme, şikâyet |
| **PWA** | Kurulabilir, çevrimdışı kayıt girişi (IndexedDB kuyruğu) ve çevrimiçi olunca eşitleme, eşitleme hataları kullanıcıya gösterilir, güncellemede veri silinmez |

## 5) Gizlilik modeli (gerçekte uygulanan)

* Sağlık, beslenme, antrenman, günlük kayıtları ve ayarlar **yalnızca sahibi** tarafından okunabilir (RLS). Başka kullanıcı bu tablolara hiçbir sorguyla erişemez.
* Arkadaşlar/gruplar ham kayıt görmez; yalnızca `SECURITY DEFINER` özet fonksiyonlarından (`friends_overview`, `group_leaderboard`) **kullanıcının izin verdiği** sayıları alır.
  Varsayılanlar: antrenman özeti **arkadaşlara açık**, grup sıralaması **kapalı**, beslenme özeti **kapalı**. Profil → Gizlilik’ten değiştirilir.
* Arkadaşlık/engel/grup işlemleri yalnızca RPC’lerle yapılır (kendi isteğini kendin kabul edemezsin). Engellenen kişi mesaj atamaz, profilini göremez.
* API anahtarları istemciye gitmez. `service_role` kullanılmaz.
* **Uçtan uca şifreleme YOKTUR.** Veriler HTTPS ile iletilir ve Supabase’de erişim kurallarıyla korunur; barındırıcı teknik olarak erişebilir. Uygulamada bu açıkça yazılıdır.

## 6) Testler

```bash
npm run typecheck     # TypeScript
npm test              # birim testleri (68)
npm run test:sql      # veritabanı şeması + RLS (65) — kendi geçici PostgreSQL’ini kurar (PostgreSQL 16 ikilileri gerekir) ya da DATABASE_URL kullanır
npm run build         # üretim derlemesi
npm run test:e2e      # tarayıcı uçtan uca (Playwright + Chromium gerekir; sahte Supabase ile) — ayrıntı için TEST_REPORT.md
```

`test:e2e` için: `npm i -D playwright && npx playwright install chromium` (ya da global Playwright kurulumu; `NODE_PATH`).
E2E testi **gerçek Supabase değil**, aynı şemayı çalıştıran gerçek PostgreSQL üzerindeki küçük bir taklit sunucu kullanır (bkz. TEST_REPORT.md → sınırlar).

## 7) Dizin yapısı

```
supabase/schema.sql            Tüm tablolar, RLS, tetikleyiciler, RPC’ler, depolama, realtime
src/app/                       Sayfalar + API rotaları (/api/ai, /api/account/delete, /auth/callback, /auth/reset)
src/components/                AppProvider (veri+senkron), AppShell, auth/, views/ (Home, Workout, Nutrition, Ai, Social, Profile), ui/
src/lib/                       db (eşleyiciler, pull), offline (IndexedDB kuyruğu, sync), nutrition (tahminci), ai, social, stats, dates, supabase
public/                        manifest.json, sw.js, icons/
tests/                         unit/, sql/, e2e/
scripts/e2e.sh                 E2E’yi tek komutla çalıştırır
```

## 8) Eski HTML uygulamasından neler taşındı / değişti

Eski tek dosyalık uygulamanın tasarımı (siyah/antrasit/altın, cam kartlar, kenar çubuğu + mobil alt menü, Inter yazı tipi) ve bölümleri
(Ana Sayfa, Antrenman, Beslenme, AI Asistan, Sosyal, Profil) taşındı. Taşınmayanlar ve nedenleri: tarayıcıda SHA-256’lı yerel “hesaplar”
(sahte kimlik doğrulama), tarayıcıda saklanan API anahtarı, her cihaza özel sahte sosyal veriler. Ayrıntı: `TEST_REPORT.md` → “Eski projedeki kusurlar”.
