# ArsaDuragi — Azure-a yayım rehberi

Bu rehber layihəni **bir Azure App Service (Linux B1)** və **Azure SQL Database (pulsuz təklif)** üzərində işə salır.
Sayt, API və şəkillər eyni hostdan gəlir, ona görə CORS və ayrıca frontend hostinqi lazım deyil.

```
Brauzer ──HTTPS──> App Service (Linux B1, .NET 8)
                     ├─ /            React build (wwwroot, SPA fallback)
                     ├─ /api/*       ASP.NET Core API
                     ├─ /uploads/*   şəkillər: /home/data/uploads (deploy-dan asılı deyil)
                     └──> Azure SQL Database (free offer, serverless)
```

Köhnə Render + Neon + Cloudflare yolu üçün bax: [DEPLOY.md](DEPLOY.md).

---

## 1. Xərc

| Resurs | Plan | Təxmini aylıq xərc |
|---|---|---|
| App Service plan | Linux **B1** (1 vCPU, 1.75 GB RAM, 10 GB disk) | East US-da ~$13.14; digər regionlarda Portal-da göstərilən qiymət |
| Azure SQL Database | **Free offer** (serverless, 100 000 vCore-saniyə, 32 GB) | $0 — limit dolanda ödəniş yox, baza ayın sonuna qədər dayanır |
| HTTPS sertifikatı | `*.azurewebsites.net` və App Service Managed Certificate | $0 |
| **Cəmi** | | **~ B1 qiyməti** (çıxan trafik kiçik saytda cüzidir) |

Resursu yaratmazdan əvvəl qiyməti seçdiyiniz region üçün Portal-ın "Pricing / Cost summary" kartında yoxlayın.

### Vacib: SQL Free limiti

Pulsuz baza ayda **100 000 vCore-saniyə** verir. Baza minimum **0.5 vCore** ilə işlədiyi üçün bu, ayda
təxminən **55 saat oyaq qalmaq** deməkdir. Baza son sorğudan **15 dəqiqə** sonra yuxuya gedir (bu müddət dəyişmir),
yəni hər "oyanma" ən azı ~15 dəqiqə sərf edir.

- Az ziyarət olunan saytda bu kifayətdir.
- Saytı gün ərzində tez-tez kimsə açırsa (axtarış botları da daxil), limit ayın ortasında bitə bilər. "Auto-pause until
  next month" rejimində baza **ayın sonuna qədər əlçatmaz** olur və sayt elanları göstərə bilməz.
- Portal-da bazanın **Overview → Free monthly vCore amount** göstəricisinə baxın və **Metrics → Free amount remaining**
  üçün pulsuz xəbərdarlıq (məsələn, 10 000-dən az qalanda) yaradın.
- Trafik artarsa ucuz və həmişə oyaq alternativ: **Basic (DTU) 5 DTU, 2 GB** — təxminən $5/ay.

---

## 2. Paketi hazırlamaq (lokal)

Repo kökündə:

```powershell
powershell -ExecutionPolicy Bypass -File deploy\build-zip.ps1
```

Skript frontend və backend testlərini işə salır, `linux-x64` üçün publish edir, React build-i `wwwroot/` altına qoyur və
`artifacts\ArsaDuragi-<commit>.zip` yaradır. Sonra arxivi açıb yoxlayır: parol, JWT açarı, connection string, `.env`,
`uploads` və dev ünvanları paketdə olmamalıdır. Yoxlama keçməsə arxiv silinir.

---

## 3. Azure resurslarını yaratmaq (Portal)

Hamısını **eyni regionda** və **bir resource group**-da yaradın (məsələn `rg-arsaduragi`), sonra lazım olsa bir kliklə silmək olar.
Azərbaycandakı istifadəçilər üçün Avropa regionları (məs. Germany West Central, Poland Central, North Europe) yaxındır.
Pulsuz SQL bazası üçün seçilən region abunəlikdəki bütün pulsuz bazalara aid olur və sonra dəyişmir.

### 3.1 Azure SQL Database (pulsuz)

1. **Create → SQL Database**. "Want to try Azure SQL Database for free?" banerində **Apply offer**.
2. Database name: `arsaduragi`. Server: **Create new** (məs. `sql-arsaduragi`), eyni region.
   Authentication: **SQL authentication** — admin istifadəçi adı və **güclü parol** (parolu yalnız özünüz saxlayın).
3. **Behavior when free limit reached: _Auto-pause the database until next month_** (ödəniş yaranmasın deyə).
4. Cost summary kartında **Estimated cost/month: $0** göründüyünü yoxlayın.
5. **Networking**: Connectivity method — *Public endpoint*; **Allow Azure services and resources to access this server — Yes**.
   Öz IP-nizi yalnız bazaya özünüz qoşulacaqsınızsa əlavə edin.
6. Yaradıldıqdan sonra **Connection strings → ADO.NET (SQL authentication)** sətrini kopyalayın. `{your_password}` yerinə parolu
   **yalnız App Service konfiqurasiyasında** yazacaqsınız (aşağıda).

### 3.2 App Service

1. **Create → Web App**.
   - Publish: **Code**, Runtime stack: **.NET 8 (LTS)**, Operating system: **Linux**, Region: bazanın regionu.
   - Pricing plan: **Basic B1** (yeni plan, məs. `asp-arsaduragi`).
   - Deployment / GitHub Actions: **söndürülü** (ZIP ilə deploy edirik).
2. Yaradıldıqdan sonra **Settings → Configuration → General settings**:
   - **Startup Command**: `dotnet ArsaDuragi.API.dll`
   - **Always On: On** (Always On `/` ünvanını çağırır — bu, saytın `index.html`-idir, bazanı oyatmır).
   - **HTTPS Only: On**, **Minimum TLS: 1.2**, **FTP state: Disabled**.
3. **Monitoring → Health check**: Path `/health` (bazaya toxunmur).

---

## 4. Konfiqurasiya (sirlər yalnız burada)

**Settings → Environment variables**. Dəyərlər repo-ya və ZIP-ə heç vaxt düşmür.

### Connection strings

| Name | Value | Type |
|---|---|---|
| `DefaultConnection` | 3.1-dəki ADO.NET sətri, parol daxil | **SQLAzure** |

### App settings

| Ad | Dəyər | Qeyd |
|---|---|---|
| `Jwt__Secret` | ən az 32 simvol təsadüfi dəyər | aşağıdakı əmrlə yaradın |
| `Seed__AdminEmail` | admin Gmail ünvanı | defolt: `appsettings.json`-dakı ünvan |
| `Seed__AdminPassword` | ilk admin parolu (8+ simvol, böyük/kiçik hərf, rəqəm) | **yalnız ilk işə salma üçün**, sonra silin |
| `Database__AutoMigrate` | `true` | EF Core migrasiyaları tətbiq başlayanda tətbiq olunur |
| `Site__PublicUrl` | `https://<app>.azurewebsites.net` | sitemap linkləri; öz domen qoşulanda dəyişin |
| `SCM_DO_BUILD_DURING_DEPLOYMENT` | `false` | paket artıq build olunub |

JWT açarını lokal PowerShell-də yaradın və nəticəni birbaşa Portal-a yapışdırın:

```powershell
$b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
```

**Avtomatik (kodda) — əlavə etmək lazım deyil.** Tətbiq App Service-də işlədiyini `WEBSITE_SITE_NAME` ilə tanıyır və bunları özü
qoyur (`Backend/ArsaDuragi.API/Extensions/AppServiceDefaults.cs`). İstənilən birini App settings ilə əvəz etmək olar:

| Ayar | Dəyər |
|---|---|
| `FileStorage:RootPath` | `/home/data/uploads` — şəkillər deploy-dan sonra qalır |
| `DataProtection:KeysPath` | `/home/data/keys` — şifrə bərpası linkləri restart-dan sonra etibarlı qalır |
| `ForwardedHeaders:Enabled`, `TrustAllProxies` | `true` — HTTPS və ziyarətçinin real IP-si görünür |
| `Database:ConnectTimeoutSeconds` | `60` — yatmış bazanın oyanmasını gözləyir |

### E-poçt (qeydiyyat üçün vacib)

Qeydiyyat yalnız `@gmail.com` ünvanı və e-poçtla gələn 6 rəqəmli kodla işləyir. SMTP olmadan kodlar yalnız loga yazılır və
**heç kim qeydiyyatdan keçə bilməz** (admin hesabı seed ilə təsdiqlənmiş yaradıldığı üçün işləyir).
Gmail üçün: Google hesabında 2 addımlı doğrulamanı açın → **App passwords** → yeni parol yaradın.

| Ad | Dəyər |
|---|---|
| `Email__Enabled` | `true` |
| `Email__Host` | `smtp.gmail.com` |
| `Email__Port` | `587` |
| `Email__EnableSsl` | `true` |
| `Email__Username` | göndərən Gmail ünvanı |
| `Email__Password` | Gmail **App Password** (adi parol yox) |
| `Email__FromAddress` | göndərən Gmail ünvanı (Gmail başqa ünvandan göndərməyə icazə vermir) |
| `Email__FromName` | `ArsaDuragi` |
| `Contact__NotifyEmail` | (istəyə bağlı) əlaqə formasının nüsxəsi; boşdursa admin ünvanına gedir |

Saxladıqdan sonra tətbiq yenidən başlayır.

---

## 5. Deploy

**Azure CLI** ilə (tövsiyə olunur):

```powershell
az login
az webapp deploy --resource-group rg-arsaduragi --name <app> --src-path artifacts\ArsaDuragi-<commit>.zip --type zip
```

Deploy yalnız `/home/site/wwwroot`-u əvəz edir; `/home/data` (şəkillər, açarlar) toxunulmaz qalır.

### İlk işə salma

1. **Log stream**-də migrasiyaların tətbiq olunduğunu və xəta olmadığını yoxlayın. Baza yatıbsa ilk sorğu ~1 dəqiqə çəkə bilər.
2. Admin ilə daxil olun və parolun işlədiyini yoxlayın.
3. **`Seed__AdminPassword` ayarını silin** (hesab artıq yaradılıb; parolu sonra profil səhifəsindən dəyişin).

---

## 6. Yoxlama siyahısı

| Yoxlama | Gözlənilən |
|---|---|
| `https://<app>.azurewebsites.net/` | ana səhifə açılır |
| `/properties` və `/properties/<id>` birbaşa açmaq və yeniləmək | səhifə açılır (404 yox) |
| `/api/cities` | JSON, 200 |
| `/api/olmayan-unvan` | JSON, 404 |
| `/uploads/properties/0/olmayan.webp` | 404 |
| `/health` | `{"status":"ok"}` |
| `http://` ilə açmaq | `https://`-ə yönləndirilir |
| Admin girişi | uğurlu |
| SMTP varsa: qeydiyyat, e-poçt kodu | kod gəlir, hesab yaranır |
| Elana şəkil yükləmək → **eyni ZIP-i yenidən deploy etmək** → şəkli açmaq | şəkil hələ də açılır |

---

## 7. Öz domen (sonra)

Kodda heç bir host adı yoxdur (API `/api`, şəkillər `/uploads/...` nisbi ünvanlarladır), ona görə kod dəyişmir.

1. App Service → **Custom domains → Add custom domain**; DNS-də göstərilən `CNAME`/`TXT` (və ya `A`) qeydlərini əlavə edin.
2. **Add binding** → **App Service Managed Certificate** (pulsuz).
3. `Site__PublicUrl` ayarını yeni domenə dəyişin.

---

## 8. Problemlər

| Əlamət | Səbəb / həll |
|---|---|
| Tətbiq başlamır, logda `Jwt:Secret is missing` | `Jwt__Secret` yoxdur və ya 32 simvoldan qısadır |
| `Connection string 'DefaultConnection' is missing` | Connection string adı `DefaultConnection`, tipi `SQLAzure` olmalıdır |
| İlk sorğu uzun çəkir | pulsuz baza yuxudan oyanır (normaldır) |
| Ayın ortasından elanlar açılmır | pulsuz vCore limiti bitib, baza ayın sonuna qədər dayanıb — bax: bölmə 1 |
| Şəkil yükləmə 500 verir | Log stream-ə baxın; paketdə `libSkiaSharp.so` olmalıdır (skript bunu yoxlayır) |
| Qeydiyyat kodu gəlmir | `Email__*` ayarları, Gmail App Password; logda "E-mail not sent" xəbərdarlığı |

**Geri qaytarma:** əvvəlki commit-in ZIP-ini eyni əmrlə yenidən deploy edin.
**Hər şeyi silmək:** resource group-u silin (baza və şəkillər də silinir).
