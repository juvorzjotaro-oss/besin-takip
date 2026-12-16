# Proje Kuralları ve Geliştirme Standartları (GEMINI.md)

## 1. Temel Mimari ve Maliyet Kısıtları
- **Sıfır Maliyet (Zero-Cost Policy):** Projeye kesinlikle ücretli API, kredi kartı gerektiren bulut servisi veya istek limitli (rate-limited) harici besin veritabanı (Nutritionix, Edamam, FatSecret Pro vb.) eklenmeyecektir.
- **Offline-First & Hız Önceliği:** Tüm temel arama ve hesaplama işlemleri cihaz üzerinde (0ms gecikmeyle) çalışmalıdır. Harici ağ istekleri yalnızca yerel veritabanında ve önbellekte bulunmayan barkod sorguları için yapılmalıdır.
- **PWA Uyumluluğu:** Uygulama tam ekran mobil deneyim (Progressive Web App) standartlarına uygun kalmalı; yeni eklenen bileşenler mobil dokunmatik ekranlara ve `viewport` kurallarına tam uyumlu olmalıdır.

## 2. Besin Veritabanı ve Veri Standartları
- **Yerel Veri Seti (`tr_foods.json`):** Temel gıdalar ve Türk mutfağı yemekleri yerel JSON/SQLite dosyasında tutulur. Yeni gıda eklenirken **TürKomp** ve **BLS 4.0** referans değerleri baz alınır.
- **Birim Standardı:** Veritabanındaki tüm besin değerleri kesinlikle **100 gram (100g)** üzerinden saklanır (`kcal`, `protein`, `carbs`, `fat`). Porsiyon hesaplamaları arayüz katmanında dinamik olarak `(değer * gram) / 100` formülüyle yapılır.
- **Barkod Entegrasyonu:** Barkod sorguları yalnızca ücretsiz **Open Food Facts API** (`https://openfoodfacts.org{barcode}.json`) üzerinden yapılır. API'den dönen her başarılı sonuç anında `localStorage` / `IndexedDB` önbelleğine yazılır.
- **Türkçe Arama Normalizasyonu:** Arama fonksiyonlarında Türkçe karakter duyarlılığı (`ı/i`, `ğ/g`, `ü/u`, `ş/s`, `ö/o`, `ç/c`) her zaman normalize edilerek eşleştirme yapılır.

## 3. Kodlama ve UI/UX Kuralları
- **Hafif Paket Seçimi:** Gereksiz büyük kütüphaneler kurulmayacaktır. Mevcut bağımlılıklar öncelikli olarak kullanılır.
- **Bileşen Yapısı:** İş mantığı (API çağrıları, kalori hesaplamaları, önbellek yönetimi) UI bileşenlerinin içinde yazılmaz; `src/services/` altındaki servis dosyalarında izole tutulur.
- **Hata Yönetimi:** Barkod bulunamadığında veya internet bağlantısı olmadığında uygulama çökmemeli; kullanıcıya anında "Manuel Gıda Ekle" seçeneği sunulmalıdır.
- **Dil:** Tüm kullanıcı arayüzü metinleri, uyarılar ve gıda isimleri doğal **Türkçe** olmalıdır. Kod içi değişken ve fonksiyon isimleri **İngilizce** yazılır.

## 4. Agent Çalışma Prensibi
- Kod değişikliği yapmadan önce mevcut dosya yapısını kontrol et ve yeni dosyalar üretmek yerine var olan mimariyi genişlet.
- Performansı düşürecek senkron döngülerden veya gereksiz re-render tetikleyen state güncellemelerinden kaçın.
- **Otomatik Git Güncellemesi (Deploy):** Kod, dokümantasyon (`README.md`) veya veri dosyalarında yapılan her anlamlı değişiklikten sonra değişiklikleri otomatik olarak `git add -A`, anlamlı bir Türkçe commit mesajıyla `git commit` ve `git push` ile uzak depoya gönder ki canlı site (**GitHub Pages**: `https://juvorzjotaro-oss.github.io/besin-takip/`) otomatik güncellensin. Netlify artık kullanılmamaktadır.