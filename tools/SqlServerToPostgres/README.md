# SQL Server → PostgreSQL məlumat köçürmə aləti

Köhnə SQL Server bazasındakı bütün məlumatı (istifadəçilər, rollar, şəhər/rayonlar, elanlar, şəkil qeydləri,
favoritlər, əlaqə mesajları, refresh token-lər) API-nin yaratdığı PostgreSQL bazasına köçürür. Bir dəfəlik alətdir,
`Backend/ArsaDuragi.sln`-ə daxil deyil.

## İşə salma

1. PostgreSQL bazası hazır olmalıdır: API-ni bu bazaya qarşı **bir dəfə** işə salın (migrasiyalar cədvəlləri yaradır),
   sonra API-ni dayandırın.
2. Repo kökündə:

```powershell
dotnet run --project tools/SqlServerToPostgres -- `
  --source "Server=DESKTOP-41GG1BB\SQLEXPRESS;Database=ArsaDuragiTestDb;Trusted_Connection=True;TrustServerCertificate=True" `
  --target "Host=localhost;Port=5432;Database=arsaduragi;Username=postgres;Password=..."
```

3. Alət `yes` yazmağınızı gözləyir: PostgreSQL-dəki **mövcud sətirlər silinir** (seed-in yaratdığı rollar, admin,
   rayonlar, demo elanlar) və SQL Server-dəki məlumatla əvəz olunur.

## Bilməli olduqlarınız

- Hər şey **bir tranzaksiyada** gedir: xəta olarsa PostgreSQL-də heç nə dəyişmir.
- Id-lər saxlanılır (`/properties/12` linkləri işləməyə davam edir), sonra identity sequence-lər yenilənir.
- Tarixlər UTC kimi köçürülür (API onları həmişə UTC yazırdı).
- 6 rəqəmli e-poçt kodları köçürülmür (onsuz da 30 dəqiqəlikdir).
- **Şəkillər bazada deyil**: `Backend/ArsaDuragi.API/wwwroot/uploads` qovluğu yerində qalırsa, heç nə etmək lazım deyil;
  başqa serverə köçürsünüzsə, qovluğu da köçürün.
- İstifadəçilərin parolları (hash) olduğu kimi köçürülür, hamı köhnə parolu ilə daxil ola bilər.
