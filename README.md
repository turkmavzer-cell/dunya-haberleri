# Dünya Haberleri (Android & Expo)

Dünyanın farklı ülkelerinden güncel haberleri anlık olarak çeken ve yabancı dildeki tüm haber başlıklarını & özetlerini **otomatik olarak Türkçeye çeviren** Instagram tarzı mobil haber uygulaması.

## Özellikler

- **Instagram Tarzı Hızlı Akış (Reels):** Tam ekran dikey kaydırma ile haberler arasında hızlıca gezinin.
- **Başlıklar Menüsü:** Üstte Instagram Hikayeleri tarzı ülke seçici, kategori filtreleri (`Tümü`, `Dünya`, `Ekonomi`, `Teknoloji`, `Spor`, `Bilim`, `Sağlık`) ve Türkçe başlık araması.
- **30+ Ülke & Otomatik Türkçe Çeviri:** Türkiye, ABD, Almanya, İngiltere, Fransa, Japonya, Güney Kore, İtalya, İspanya, Rusya, Brezilya ve daha birçok ülkenin güncel haberleri otomatik olarak Türkçeye çevrilir. İsterseniz haber detayında orijinal dil ile Türkçe arasında geçiş yapabilirsiniz.
- **Kaydedilenler:** Beğendiğiniz haberleri yer imlerine ekleyip daha sonra okuyabilirsiniz.

## Kurulum ve Çalıştırma

### 1. Bağımlılıkları Yükleyin
```bash
npm install
```

### 2. Android Telefonda Çalıştırma (Expo Go)
1. Android telefonunuza Google Play Store'dan **Expo Go** uygulamasını yükleyin.
2. Bilgisayarınızda geliştirme sunucusunu başlatın:
   ```bash
   npx expo start
   ```
3. Ekranda çıkan QR kodu Expo Go ile okutun (bilgisayar ve telefon aynı Wi-Fi ağında olmalıdır).

### 3. Android APK Oluşturma (EAS Build)
Doğrudan telefona kurulabilir `.apk` dosyası üretmek için:
```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```
