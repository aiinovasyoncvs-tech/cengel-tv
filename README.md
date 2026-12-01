# Çengel TV

Yurt için dijital yayın ekranı (ScreenCloud benzeri) ve yönetim paneli.

- **Yayın ekranı:** `/yayin` → "Hangi ekrana giriş yapmak istersiniz?" → `/yayin/<ekran-id>`. Şifre gerekmez. Çift tıklayınca tam ekran olur.
- **Yönetim paneli:** `/panel` (şifre: `ADMIN_PASSWORD`).

## Özellikler
- Ekranlar (Lobi TV, Yemekhane TV…), her ekran kendi linkiyle.
- Playlistler: 5 adımlı sihirbaz (temel bilgiler, pencere sayısı, kutular + sürükleyerek boyut, içerik sırası/süresi/geçiş/tam ekran, zamanlama: sürekli / gün-saat / namaz vakti). Aynı anda aktif playlistler ayarlanan dakikada bir sırayla döner; namaz vakti playlistleri öne geçer.
- İçerikler: görsel/video yükleme (sürükle-bırak), metin duyurusu, geri sayım; sağ tık menüsü.
- Vazifeler (dönen kartlar), haftalık imam/müezzin, Günün görevleri, Program akışı (alt şerit geri sayımı).
- Namaz vakitleri (adhan kütüphanesi, Diyanet/Turkey yöntemi + dakika düzeltmesi), vakte X dk kala namaz modu: solda söz/hadis, ortada büyük sayaç, sağda imam-müezzin, altta 6 vakit.
- Ekranlar 10 sn'de bir değişiklikleri çeker; bağlantı koparsa son içerikle devam eder.

## Yerelde çalıştırma
```
npm install
npm run dev     # http://localhost:3000  (yerel şifre: cengel)
```
Veriler `data/db.json`, yüklenen dosyalar `data/uploads/` içinde tutulur.

## Vercel'e kurulum
1. Vercel'de **Add New → Project → Import** ile bu GitHub deposunu seçin (Framework: Next.js, ayar gerekmez).
2. Projenin **Storage** sekmesinden:
   - **Upstash for Redis** (Marketplace) oluşturup projeye bağlayın → `KV_REST_API_URL`, `KV_REST_API_TOKEN` otomatik gelir.
   - **Blob** deposu oluşturup bağlayın → `BLOB_READ_WRITE_TOKEN` otomatik gelir.
3. **Settings → Environment Variables:** `ADMIN_PASSWORD` (panel şifresi) ve `AUTH_SECRET` (uzun rastgele metin) ekleyin.
4. **Redeploy.** İlk açılışta örnek verilerle başlar.
