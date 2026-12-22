# FitTrack

Mobil öncelikli kişisel fitness takip PWA başlangıç projesi.

## Çalıştırma
1. Node.js 20+ kur.
2. Proje klasöründe `npm install`
3. `npm run dev`
4. Tarayıcıda Vite'ın verdiği adresi aç.

## Mevcut MVP
- Dashboard ve kilo grafiği
- IndexedDB ile cihazda haftalık ölçüm kayıtları
- Ölçüm düzenleme/silme
- Fotoğraf seçme/kamera yakalama ve cihazda yerel arşiv
- Antrenman kayıtları
- JSON yedeği
- PWA manifest ve service worker

## Önemli sınırlar
Bu ilk sürüm Google Drive'a bağlanmaz. Fotoğraflar IndexedDB içinde bu tarayıcı/cihazda saklanır. Drive OAuth için Google Cloud projesi, OAuth istemci kimliği, yönlendirme URI'leri ve güvenli bir backend gerekir. Bu bilgiler olmadan Drive'a yükleme yapılmış gibi gösterilmez. JSON yedeği şu anda fotoğrafların kendisini içermez.

Veriler cihazın tarayıcı depolamasında tutulur; tarayıcı verisini silmek kayıtları silebilir. Düzenli dışa aktarma yap.


## GitHub Pages ile yayınlama
Bu depo adı `fittrack` olduğu için Vite base yolu `/fittrack/` olarak ayarlanmıştır. `main` dalına gönderilen her commit GitHub Actions ile otomatik derlenip Pages'e yayınlanır. GitHub deposunda Settings > Pages > Build and deployment > Source alanını `GitHub Actions` seçin.

Yayın adresi: https://mkadirgulgun.github.io/fittrack/
