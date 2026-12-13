# ArsaDuragi — Canlıya alma rehberi

> Azure App Service + Azure SQL ile tek sunucuda kurulum için: [DEPLOY-AZURE.md](DEPLOY-AZURE.md)

Kurulum: **Cloudflare Pages** (site) → **Render** (API, Starter $7/ay) → **Neon** (PostgreSQL, ücretsiz) + **Cloudflare R2** (fotoğraflar, ücretsiz).

```
Tarayıcı ──> Cloudflare Pages (site + /api proxy) ──> Render (ASP.NET API) ──> Neon (PostgreSQL)
                                                                   └──────> Cloudflare R2 (fotoğraflar)
```

Toplam süre: ~30 dakika. Aşağıdaki değerleri bir not dosyasında toplayın; en sonda Render'a ve Cloudflare'e yapıştıracaksınız. **Bu değerleri kimseyle paylaşmayın ve repoya koymayın.**

| # | Değer | Nereden |
|---|---|---|
| A | Neon bağlantı adresi (`postgresql://...`) | Adım 2 |
| B | R2 S3 adresi (`https://<id>.r2.cloudflarestorage.com`) | Adım 3 |
| C | R2 Access Key ID | Adım 3 |
| D | R2 Secret Access Key | Adım 3 |
| E | R2 genel adresi (`https://pub-....r2.dev`) | Adım 3 |
| F | Gmail adresi + Gmail App Password | Adım 4 |
| G | Admin e-postası + admin şifresi (en az 8 karakter, büyük/küçük harf, rakam) | Kendiniz belirleyin |

---

## 1. Kod GitHub'da olmalı

Render ve Cloudflare kodu GitHub'dan çeker. Canlıya alınacak dal (ör. `main`) güncel olmalı.

## 2. Neon (veritabanı)

1. <https://neon.tech> → hesap açın → **New Project**.
2. Ad: `arsaduragi`, PostgreSQL 16+, bölge: **AWS Europe (Frankfurt)** (Render ile aynı bölge = hızlı).
3. **Connection string**'i kopyalayın (`postgresql://...?sslmode=require`) → **A**.

Tablolar API ilk açıldığında otomatik oluşturulur.

## 3. Cloudflare R2 (fotoğraflar)

1. <https://dash.cloudflare.com> → **R2 Object Storage** → (ilk kez: ödeme bilgisi istenebilir; 10 GB'a kadar ücretsizdir).
2. **Create bucket** → ad: `arsaduragi-photos`.
3. Bucket → **Settings** → **Public access** → **R2.dev subdomain** → *Allow*. Görünen `https://pub-....r2.dev` adresi → **E**.
4. R2 ana sayfası → **Manage API tokens** → **Create API token**: izin *Object Read & Write*, yalnız `arsaduragi-photos` bucket'ı.
   Çıkan **Access Key ID** → **C**, **Secret Access Key** → **D**, **S3 endpoint** (`https://<id>.r2.cloudflarestorage.com`, sonundaki bucket adı olmadan) → **B**.

## 4. Gmail App Password (mail gönderimi)

1. Gönderici Gmail hesabında 2 adımlı doğrulama açık olmalı.
2. <https://myaccount.google.com/apppasswords> → yeni uygulama şifresi → 16 karakterlik şifre → **F** (Gmail adresiyle birlikte).

## 5. Render (API)

1. <https://render.com> → hesap açın → ödeme yöntemi ekleyin (Starter planı $7/ay).
2. **New** → **Blueprint** → GitHub reposunu seçin → dal: canlı dal. Render `render.yaml` dosyasını okur.
3. İstenen değerleri girin:

   | Anahtar | Değer |
   |---|---|
   | `ConnectionStrings__DefaultConnection` | A |
   | `FileStorage__S3__ServiceUrl` | B |
   | `FileStorage__S3__AccessKeyId` | C |
   | `FileStorage__S3__SecretAccessKey` | D |
   | `FileStorage__S3__PublicBaseUrl` | E |
   | `Email__Username` ve `Email__FromAddress` | Gmail adresi (F) |
   | `Email__Password` | Gmail App Password (F) |
   | `Seed__AdminEmail` / `Seed__AdminPassword` | G |
   | `Site__PublicUrl` ve `Cors__AllowedOrigins__0` | Şimdilik `https://example.com` yazın, 7. adımda düzelteceğiz |

4. **Apply** → ilk derleme 5–10 dakika sürer. Bittiğinde servisin adresini not edin: `https://arsaduragi-api.onrender.com` gibi.
5. Kontrol: tarayıcıda `https://<render-adresi>/health` → `{"status":"ok"}`.
6. Servis → **Environment** → `ForwardedHeaders__ProxySecret` değerini kopyalayın (Render üretti) → 6. adımda lazım.

## 6. Cloudflare Pages (site)

1. Cloudflare → **Workers & Pages** → **Create** → **Pages** → **Connect to Git** → repoyu seçin.
2. Ayarlar:
   - Production branch: canlı dal
   - Framework preset: *None*
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Root directory: `Frontend`
3. **Environment variables** (Production):
   - `NODE_VERSION` = `22`
   - `API_ORIGIN` = Render adresi (ör. `https://arsaduragi-api.onrender.com`, sonda `/` yok)
   - `PROXY_SECRET` = 5.6'da kopyalanan değer (*Encrypt* seçin)
4. **Save and Deploy**. Site adresi: `https://arsaduragi.pages.dev` gibi.

## 7. Site adresini API'ye bildirin

Render → servis → **Environment**:
- `Site__PublicUrl` = Pages adresi
- `Cors__AllowedOrigins__0` = Pages adresi

**Save changes** → Render yeniden başlatır.

## 8. Son kontrol

- [ ] Site açılıyor, ilanlar sayfası boş liste gösteriyor (hata yok).
- [ ] `/login` → admin (G) ile giriş → `/admin` açılıyor.
- [ ] Admin panelinde ilan oluşturun, fotoğraf yükleyin → fotoğraf görünüyor (adres `pub-....r2.dev` ile başlıyor).
- [ ] Başka bir Gmail ile kayıt olun → kod maili geliyor (Spam klasörüne de bakın).
- [ ] Çıkış yapıp tekrar girin; 20 dakika sonra sayfayı yenileyin → hâlâ girişli (cookie yenilemesi çalışıyor).
- [ ] `https://<pages-adresi>/sitemap.xml` ilan linklerini Pages adresiyle gösteriyor.

## Güncellemeler

Canlı dala her `git push` sonrası Render API'yi, Cloudflare siteyi otomatik yeniden yayınlar. Veritabanı değişiklikleri (migration'lar) API açılırken otomatik uygulanır.

## Notlar

- **Yerel geliştirme değişmedi:** yerelde LocalDB (SQL Server) ve `wwwroot/uploads` kullanılır. Canlıda `Database__Provider=Postgres` ve `FileStorage__Provider=S3` ayarları devreye girer.
- **Neon ücretsiz planı:** veritabanı boşta kalınca uyur, ilk istekte ~1 sn içinde uyanır. `/health` veritabanına dokunmaz, bu yüzden uyumasını engellemez.
- **Kendi alan adınız olursa:** Cloudflare Pages'e *Custom domain* ekleyin, ardından 7. adımı yeni adresle tekrarlayın. Mail için alan adıyla Brevo kullanmak spam sorununu çözer.
- **Hata ayıklama:** Render → servis → **Logs**; Cloudflare → Pages → proje → **Functions** → *Real-time logs*.
