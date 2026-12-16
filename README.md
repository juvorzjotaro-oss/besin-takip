# BesinTakip — Günlük Besin ve Kalori Takip Asistanı (PWA)

BLS 4.0 (Max Rubner-Institut) ve USDA FoodData Central kaynak önceliğine sahip, gün bazlı izole, sunucusuz (localStorage + JSON yedekleme), Netlify ve PWABuilder Android APK uyumlu Progressive Web App.

## Özellikler
- **Günlük İzolasyon (`gg.aa.yyyy`)**: Her günün besin listesi, sohbet geçmişi ve günlük toplamları kendi içinde izole saklanır.
- **Metin & Fotoğraf Analizi**: Google Gemini API üzerinden yazılı besin kayıtları ve yemek fotoğrafları analiz edilir.
- **Kaynak Güvenilirliği**: BLS 4.0 ve USDA FoodData Central öncelikli; çiğ/pişmiş ayrımı, çift kayıt önleme ve belirsiz miktarlarda netleştirici soru sorma kuralları yerleşiktir.
- **Okunabilir Sunum**: Klasik tablo yerine düzenli metin/kart yapısı ve tek tıkla metin kopyalama.
- **Çevrimdışı & PWA**: `manifest.json`, `192x192` / `512x512` ikonlar ve `service-worker.js` ile tam PWA uyumluluğu.
- **Yerel Veri & Yedekleme**: Veriler cihazda `localStorage` içinde saklanır; JSON dışa aktarma ve geri yükleme desteklenir.

## Yerel Geliştirme
```bash
npm install
npm run dev
```

## Netlify'da Yayınlama
1. Bu klasörü bir GitHub deposuna yükleyin (veya Netlify'a doğrudan sürükle-bırak yapın).
2. Netlify, `netlify.toml` dosyasını otomatik algılar:
   - Build command: `npm run build`
   - Publish directory: `dist`
3. Yayınlandıktan sonra siteyi açın, sağ üstteki **Ayarlar** simgesinden kendi **Google Gemini API anahtarınızı** girin.

## PWABuilder ile Android APK Oluşturma
1. Netlify üzerinden aldığınız `https://...netlify.app` adresini [PWABuilder](https://www.pwabuilder.com/) adresine yapıştırın.
2. `manifest.json`, `service-worker.js` ve `192x192` / `512x512` ikonların yeşil onay aldığını görün.
3. **Package For Stores → Android** seçeneğinden APK / AAB paketini indirip Android cihazınıza kurun.
