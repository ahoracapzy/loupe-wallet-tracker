# Loupe: dolandırıcı token ve izin kontrolü olan ücretsiz kripto cüzdan takipçisi

<div align="center">

[English](../../README.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português](README.pt.md) · [Русский](README.ru.md) · **Türkçe** · [العربية](README.ar.md) · [简体中文](README.zh.md) · [日本語](README.ja.md) · [فارسی](README.fa.md)

</div>

<p align="center"><img src="../images/loupe-hero.png" alt="Loupe: Pano: her şey tek bakışta" width="900"></p>

> Herhangi bir kripto cüzdanın içinde gerçekte ne olduğunu görün; dolandırıcı token'ları ve riskli izinleri paranız gitmeden fark edin. Salt okunur: seed ifadesi yok, hesap yok.

**Loupe**, herhangi bir herkese açık kripto cüzdanı (Ethereum, Base, Arbitrum, Optimism, Polygon, BNB Chain ve Solana) izlemenizi sağlayan, Windows için ücretsiz ve özel bir masaüstü uygulamasıdır. Cüzdanda neler olduğunu gösterir, dolandırıcı token'lara (honeypot, sahte token, neredeyse hiç likidite yok) karşı uyarır, bir dolandırıcının cüzdanı boşaltmasına yol açabilecek token izinlerini listeler ve para göndermeden önce adresi bildirilmiş dolandırıcılıkların herkese açık veri tabanında kontrol eder. Bir **salt okunur cüzdan takipçisidir**: yalnızca herkese açık bir adres yapıştırırsınız; seed ifadesi, özel anahtar veya "cüzdanı bağla" düğmesi yoktur.

## Neden Loupe

- **Salt okunur ve özel.** Seed ifadesi, özel anahtar, hesap yok. Cüzdan listeniz bilgisayarınızda kalır.
- **Yerleşik dolandırıcılık koruması.** Token, izin (allowance) ve dolandırıcı adres kontrolleri sade bir dille anlatılır.
- **Cüzdan izlemek için yapıldı.** Balinaları, arkadaşlarınızı, kendi cüzdanlarınızı veya şüpheli adresleri takip edin; bir şey değişince masaüstü bildirimi alın.
- **Ücretsiz, reklamsız, 10 dil.** Uygulama kendi sunucusundan kendini günceller.

## Özellikler

- Ethereum, Base, Arbitrum, Optimism, Polygon, BNB Chain ve Solana üzerindeki her cüzdanı izleyin: toplam değer, her token ve portföydeki payı.
- Her token için dolandırıcılık ve risk kontrolü: honeypot, satılamayan token, yüksek vergi, çok düşük likidite, yepyeni havuzlar, tehlikeli sözleşme yetkileri.
- **İzin kontrolü:** bir cüzdanın token'larını hangi uygulamaların harcayabildiğini görün; riskli ve sınırsız izinler önce gelir, Revoke.cash'e tek tıkla bağlantı vardır.
- **Para göndermeden önce adres kontrolü:** bildirilmiş dolandırıcı adreslerin herkese açık veri tabanına sorar (kimlik avı, hırsızlık, honeypot, karıştırıcı, yaptırım).
- **Token denetleyici:** herhangi bir token sözleşme adresini yapıştırın, satın almadan önce güvenlik raporu alın.
- Alım, satım, büyük hareket ve yeni riskli token için etkinlik akışı ve masaüstü bildirimleri; sistem tepsisi simgesiyle arka planda izlemeye devam eder.
- **Gizlilik modu:** ekran paylaşırken tek tıkla (Ctrl+Shift+H) tüm tutarları bulanıklaştırın.
- **Uygulama kilidi:** isteğe bağlı PIN, hareketsizlikte otomatik kilit ve "Şimdi kilitle" düğmesi.
- Cüzdan listelerini CSV veya metinden içe aktarın, listenizi veya bir cüzdanın varlıklarını CSV olarak dışa aktarın, yedek dosyası kaydedip geri yükleyin.
- Koyu ve açık tema, sağdan sola yazı desteği ve 10 dil: English, Español, Français, Deutsch, Português, Русский, Türkçe, العربية, 简体中文, 日本語.
- Uygulama içinde, kendi güncelleme sunucumuzdan ve dijital imza ile doğrulanan güncellemeler.

## Ekran görüntüleriyle tur

Uygulamanın tüm ekranları, numaralı işaretlerle. Ekran görüntülerinde uydurma örnek cüzdanlar ve bakiyeler kullanılmıştır; önizleme sürümünde alınmıştır.

### 1. Saniyeler içinde başlayın

![Saniyeler içinde başlayın - Loupe](../images/loupe-empty-watchlist-example-wallets.png)

1. Bir cüzdan adresi ekleyin
2. Loupe'un çalıştığını görmek için iki örnek cüzdan yükleyin
3. Tüm bir listeyi tek seferde içe aktarın

### 2. Pano: her şey tek bakışta

![Pano: her şey tek bakışta - Loupe](../images/loupe-crypto-portfolio-dashboard.png)

1. Takip ettiğiniz tüm cüzdanların toplam değeri
2. Son 7 gündeki değişim
3. Kaç riskli token bulundu
4. Grafiğin zaman aralığını değiştirin
5. Tüm cüzdanlardaki en büyük varlıklarınız
6. Son alımlar, satımlar ve yeni riskler
7. Gizlilik düğmesi: tüm tutarları bulanıklaştırır
8. Menü: Pano, İzleme listesi, Etkinlik, Token denetleyici

### 3. İzleme listesi: tüm cüzdanlarınız

![İzleme listesi: tüm cüzdanlarınız - Loupe](../images/loupe-wallet-watchlist.png)

1. Listeyi CSV dosyasına aktarın
2. Bir adres listesini içe aktarın
3. Tüm cüzdanları şimdi yenileyin
4. Yeni adres ekleyin
5. Cüzdan kartı: ayrıntılar için tıklayın
6. O cüzdandaki riskli token sayısı

### 4. Cüzdan ekleme

![Cüzdan ekleme - Loupe](../images/loupe-add-wallet-address.png)

1. Herkese açık bir adres yapıştırın (Ethereum tipi 0x… veya Solana)
2. Bir ad verin (isteğe bağlı)
3. Takibi başlatın: bağlantı veya imza gerekmez

### 5. Birçok cüzdanı tek seferde içe aktarma

![Birçok cüzdanı tek seferde içe aktarma - Loupe](../images/loupe-import-wallet-addresses-csv.png)

1. Her satıra bir adres yapıştırın, ad isteğe bağlı
2. Ya da bir CSV veya metin dosyası seçin
3. Kaç geçerli adres bulunduğunu gösterir
4. Hepsini tek tıkla ekleyin

### 6. Cüzdan ayrıntıları: gerçekte neler var

![Cüzdan ayrıntıları: gerçekte neler var - Loupe](../images/loupe-wallet-holdings-scam-token-warnings.png)

1. Listeye dön
2. Cüzdanın toplam değeri
3. Riskli token sayısı
4. Varlıkları CSV olarak dışa aktarın
5. Her token için güvenlik kararı (Sorun görünmüyor, Dikkat, Tehlike)
6. Likidite: havuzlarda token'ı destekleyen para miktarı

### 7. İzinler: bu cüzdanın token'larını kim harcayabilir

![İzinler: bu cüzdanın token'larını kim harcayabilir - Loupe](../images/loupe-token-approvals-checker-revoke.png)

1. Ağı seçin
2. İzinleri kontrol et
3. Riskli izinler en başta listelenir
4. Neden riskli göründüğünün sade açıklaması
5. Normal görünen izinler kapalı kalır
6. Kendi cüzdanınızla bir izni kaldırmak için Revoke.cash'i açın
7. İzinlerin ne olduğu, tek cümlede

### 8. Token denetleyici: bu token dolandırıcılık mı?

![Token denetleyici: bu token dolandırıcılık mı? - Loupe](../images/loupe-token-safety-checker-honeypot.png)

1. Ağı seçin
2. Token sözleşme adresini yapıştırın
3. Kontrolü çalıştırın
4. Adres denetleyiciye geçin
5. Vergiler ve önemli bilgiler (%99 satış vergisi neredeyse satamamak demektir)
6. Sade dille bulgular

### 9. Adres denetleyici: oraya para göndermek güvenli mi?

![Adres denetleyici: oraya para göndermek güvenli mi? - Loupe](../images/loupe-scam-address-checker.png)

1. Adres sekmesini açın
2. Para göndereceğiniz adresi yapıştırın
3. Kontrolü çalıştırın
4. Herkese açık bir dolandırıcılık veri tabanının kararı
5. Neden bildirildiği

### 10. Etkinlik: neler değişti

![Etkinlik: neler değişti - Loupe](../images/loupe-wallet-activity-feed.png)

1. Filtre: tümü, alımlar, satımlar veya riskler
2. Bir cüzdanı veya hepsini gösterin
3. Yeni bir riskli token göründü
4. Yenilemeler arasındaki bakiye değişimlerinden tahmin edilir

### 11. Ayarlar: dil, veri ve bildirimler

![Ayarlar: dil, veri ve bildirimler - Loupe](../images/loupe-settings-alerts-data-sources.png)

1. Dil (10 seçenek)
2. Koyu veya açık tema
3. Veri sunucularına bağlantıyı test edin
4. Cüzdanların arka planda ne sıklıkla yeniden okunduğu
5. Masaüstü bildirimleri
6. Bildirimlerin çalışması için sistem tepsisinde çalışmaya devam

### 12. Kilit, yedek ve güncellemeler

![Kilit, yedek ve güncellemeler - Loupe](../images/loupe-app-lock-backup-updates.png)

1. Hareketsizlikte uygulamayı otomatik kilitle
2. Kilidi kaldır
3. Yedek dosyası kaydet
4. Yedek dosyasından geri yükle
5. Güncellemeleri şimdi denetle
6. Güncellemeleri otomatik denetle

### 13. PIN kilidi

![PIN kilidi - Loupe](../images/loupe-pin-lock-screen.png)

1. PIN'inizi girin
2. Kilidi aç

### 14. Gizlilik modu: bakiyeleri gizle

![Gizlilik modu: bakiyeleri gizle - Loupe](../images/loupe-privacy-mode-hide-balances.png)

1. Tutarları gizle veya göster (Ctrl+Shift+H)
2. Tutarlar bulanık
3. Şimdi kilitle (PIN ayarlıysa)
4. Varlıklar da bulanık

### 15. Uygulama içinden güncellemeler

![Uygulama içinden güncellemeler - Loupe](../images/loupe-in-app-update-bar.png)

1. Yeni sürümü yükle (imzayla doğrulanır)
2. Sonra

### 16. 10 dil, sağdan sola yazı desteği, açık ve koyu tema

Arapça (sağdan sola), Japonca, Almanca ve açık tema. Ayrıca: English, Español, Français, Português, Русский, Türkçe ve 简体中文.

<p align="center"><img src="../images/loupe-arabic-rtl-dashboard.png" alt="Loupe Arabic" width="48%"> <img src="../images/loupe-japanese-dashboard.png" alt="Loupe 日本語" width="48%"> <img src="../images/loupe-german-dashboard.png" alt="Loupe Deutsch" width="48%"> <img src="../images/loupe-light-theme-dashboard.png" alt="Loupe Light" width="48%"></p>

## İndirme ve kurulum

1. [Son sürümü](https://github.com/loupebyte/loupe-wallet-tracker/releases/latest) açın ve Windows yükleyicisini indirin (`-setup.exe` ile biten dosya).
2. Çalıştırın. Uygulama yeni olduğu ve henüz bir yayıncı tarafından imzalanmadığı için Windows "Windows bilgisayarınızı korudu" ekranını gösterebilir: **Ek bilgi**, ardından **Yine de çalıştır** seçin.
3. Loupe'u açın, **Adres ekle**'ye (veya **Örnek cüzdanlarla dene**'ye) basın ve herkese açık bir adres yapıştırın.
4. Sonraki sürümler uygulamanın içine gelir: üstte bir çubuk belirir, **Şimdi güncelle**'ye basın.

Windows, resmî olarak derlenen sürümdür. macOS ve Linux kaynak koddan derlenebilir (aşağıya bakın).

## Gizlilik ve güvenlik

- Loupe'ta hesap, reklam ve izleme yoktur.
- Hiçbir zaman seed ifadesi veya özel anahtar istemez ve para hareket ettiremez.
- Takip ettiğiniz adresler yalnızca okumak için gereken herkese açık veri hizmetlerine gönderilir (Loupe sunucusu, Blockscout, DexScreener, GoPlus, RugCheck ve Solana RPC). Loupe sunucusu adres kaydı tutmaz.
- Cüzdan listeniz, ayarlarınız ve PIN'iniz (karıştırılarak saklanır) bilgisayarınızda kalır. API anahtarları yedeklere asla dahil edilmez.
- Güncellemeler kendi sunucumuzdan indirilir ve yalnızca dijital imza eşleşirse yüklenir.

## Sık sorulan sorular

### Loupe nedir?

Loupe, Windows için ücretsiz, salt okunur bir kripto cüzdan takipçisi ve dolandırıcılık denetleyicisidir. Herkese açık adresleri yapıştırırsınız; bakiyeleri, riskli token'ları, token izinlerini ve etkinliği gösterir. Seed ifadenize hiçbir zaman ihtiyaç duymaz.

### Bir kripto token'ının dolandırıcılık olup olmadığını nasıl anlarım?

**Token denetleyici**'yi açın, ağı seçin, token sözleşme adresini yapıştırın ve **Kontrol et**'e basın. Loupe honeypot'ları, çok yüksek alım veya satım vergilerini, çok küçük likiditeyi, yepyeni havuzları, gizli sahipleri ve diğer uyarı işaretlerini arar; her bulguyu sade dille açıklar.

### Token'larımı hangi uygulamaların harcayabildiğini nasıl görürüm (token izinleri)?

İzleme listenizde cüzdanı açın ve **İzinler** kartını kullanın. Loupe, token'ları hareket ettirmesine izin verilen uygulamaları listeler; riskli ve sınırsız olanlar önce gelir. Birini kaldırmak için kendi cüzdanınızla Revoke.cash bağlantısını kullanın, çünkü Loupe yalnızca okur.

### Kripto göndermeden önce bir adresin güvenli olup olmadığını nasıl kontrol ederim?

**Token denetleyici**'yi açın, **Adres** sekmesine geçin, adresi yapıştırın ve **Adresi kontrol et**'e basın. Loupe, bildirilmiş dolandırıcı adreslerin herkese açık veri tabanına sorar. Listede olmaması adresin güvenli olduğunu kanıtlamaz.

### Cüzdanı bağlamadan veya seed ifadesini paylaşmadan takip edebilir miyim?

Evet. Loupe salt izleme aracıdır: yalnızca herkesin blok gezgininde görebileceği herkese açık adrese ihtiyaç duyar.

### Hangi ağlar destekleniyor?

Ethereum, Base, Arbitrum, Optimism, Polygon, BNB Chain ve Solana. Ücretsiz herkese açık hizmetlere dayanırlar; bu yüzden bir ağ zaman zaman yavaş veya erişilemez olabilir. Bu durumda Loupe yanlış bir toplam göstermek yerine "Bazı veriler yüklenemedi" der.

### Loupe ücretsiz mi? Reklam var mı?

Ücretsizdir ve reklam yoktur. Kaynak kodu bu depoda herkese açıktır.

### Cüzdan adresimi uygulamaya yapıştırmak güvenli mi?

Cüzdan adresleri blokzincirlerinde herkese açıktır. Loupe bunları yalnızca bakiyeleri okumak için yukarıda sayılan veri hizmetlerine gönderir ve Loupe sunucusu kayıt tutmaz. Gizliliğe çok önem veriyorsanız VPN kullanın.

## Desteklenen ağlar

Ethereum, Base, Arbitrum, Optimism, Polygon, BNB Chain, Solana.

## Önemli not

Güvenlik sonuçları otomatik kontrollerden ve herkese açık veri tabanlarından (GoPlus, DexScreener, RugCheck, Blockscout) gelir. Yanlış veya geç olabilir ve yatırım tavsiyesi değildir. Her zaman kendi araştırmanızı yapın.

## Kaynak koddan çalıştırma

[Node.js](https://nodejs.org) 20 veya üzeri, [Rust](https://www.rust-lang.org/tools/install) ve bir C++ derleme aracı gerekir (Windows'ta: Visual Studio Build Tools).

```bash
npm install
npm run check        # types, lint and all automatic tests
npm run tauri dev    # opens the app in development mode
npm run tauri build  # builds the installer
```

Daha fazlası: [docs/UPDATES.md](../UPDATES.md) sürümleri ve kendi sunucunuzdan güncellemeleri, [docs/SERVER.md](../SERVER.md) isteğe bağlı salt okunur veri sunucusunu anlatır.
