# BesinTakip — Günlük Besin ve Kalori Takip Asistanı (PWA)

TürKomp ve BLS 4.0 kaynak önceliğine sahip, **çevrimdışı öncelikli (offline-first)**, 281+ yerel Türkiye besini ve ücretsiz Open Food Facts barkod destekli, gün bazlı izole Progressive Web App (PWA).

**Canlı Uygulama:** https://juvorzjotaro-oss.github.io/besin-takip/

## Özellikler
- **0ms Çevrimdışı Besin Arama (`tr_foods.json`)**: 281+ temel Türk gıdası, ev yemeği, pilav, makarna, tavuk ve sporcu besininde Türkçe karakter duyarsız anında arama ve gramaj hesaplama.
- **Ücretsiz Barkod Sorgulama**: Open Food Facts API v2 üzerinden paketli ürünlerin 100g makro değerlerini çeker ve bir sonraki aramada internetsiz çalışması için `localStorage` önbelleğine kaydeder.
- **Günlük İzolasyon (`gg.aa.yyyy`)**: Her günün besin listesi, sohbet geçmişi ve günlük toplamları kendi içinde izole saklanır.
- **Opsiyonel AI Sohbet & Fotoğraf Analizi**: Listede olmayan yemekler veya yemek fotoğrafları için Google Gemini (`gemini-3.5-flash-lite` + otomatik yedek model geçişi), Groq veya OpenRouter desteği.
- **Tam PWA & Çevrimdışı Destek**: `manifest.json`, `192x192` / `512x512` ikonlar ve `service-worker.js` ile telefon ve bilgisayara uygulama gibi kurulabilir.
- **Yerel Veri & Yedekleme**: Tüm veriler ve API anahtarı yalnızca kullanıcının kendi cihazında (`localStorage`) saklanır; JSON dışa aktarma ve geri yükleme desteklenir.

## Yerel Geliştirme
```bash
npm install
npm run dev
```

## GitHub Pages ile Otomatik Yayınlama
Bu repo `.github/workflows/deploy.yml` üzerinden **GitHub Pages**'e otomatik olarak yayınlanır:
1. GitHub reposunda **Settings → Pages** bölümüne girin.
2. **Build and deployment → Source** seçeneğini **`GitHub Actions`** olarak ayarlayın.
3. `main` dalına yapılan her `git push` sonrası uygulama otomatik derlenir ve `https://juvorzjotaro-oss.github.io/besin-takip/` adresinde yayınlanır.

## Telefona / Bilgisayara Kurulum (PWA)
- **Android / Bilgisayar (Chrome / Edge):** Canlı linki açın ve adres çubuğundaki **Uygulamayı Yükle** (veya menüden **Ana Ekrana Ekle**) seçeneğine tıklayın.
- **iPhone (Safari):** Paylaş simgesi → **Ana Ekrana Ekle**.
