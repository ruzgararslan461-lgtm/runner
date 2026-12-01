# Neon Runner

Tarayıcıda oynanabilen, HTML Canvas ile hazırlanmış basit bir koşu oyunu.

## Oyunu çalıştırma

`index.html` dosyasını tarayıcıda açın.

## GitHub Pages'te yayınlama

1. GitHub'da **New repository** seçerek yeni bir depo oluşturun.
2. `index.html`, `game.js` ve `style.css` dosyalarını deponun **ana dizinine** yükleyin. `README.md` dosyasını da ekleyebilirsiniz.
3. Depoda **Settings > Pages** bölümünü açın.
4. **Build and deployment** altında **Deploy from a branch** seçin.
5. Branch olarak `main`, klasör olarak `/(root)` seçip **Save** düğmesine basın.
6. Yayın tamamlandığında Pages bölümünde görünen bağlantıyı açın. Adres genellikle `https://kullanici-adiniz.github.io/depo-adi/` biçimindedir.

Bu proje statik dosyalardan oluştuğu için derleme veya özel bir GitHub Actions iş akışı gerektirmez.

## Kontroller

- Sol / sağ ok tuşları veya `A` / `D`: şerit değiştir
- Yukarı ok, `W` veya boşluk: zıpla
- Aşağı ok veya `S`: kay
- Oyun bittiğinde boşluk: yeniden başlat

En yüksek skor tarayıcıda saklanır. 100 coin toplandığında havai fişek gösterisi başlar.
Yaklaşık her 6 saniyede bir şeritte tren gelir. Trenlerden kaçın; trenin üzerinden geçilmez ve üzerinde coin bulunmaz. Diğer engelleri zıplayarak veya kayarak aş.
