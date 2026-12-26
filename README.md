# Arsa Durağı

Torpaq sahələrinin satışı üçün elan saytı: ziyarətçilər elanlara baxır, filtrləyir, favoritə əlavə edir və
əlaqə saxlayır; administrator elanları, şəkilləri, istifadəçiləri və mesajları idarə edir.

## Texnologiyalar

| Hissə | Texnologiya |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS 4, React Router 7 |
| Backend | ASP.NET Core 10 Web API, EF Core 10, ASP.NET Identity, JWT |
| Verilənlər bazası | PostgreSQL (lokal və production) |
| Şəkillər | lokal disk (lokal), Cloudflare R2 (production) |
| Hosting | Cloudflare Pages (sayt), Render (API) |

Sayt 6 dildədir: Azərbaycan, Türk, İngilis, Alman, İspan və Rus.

## Qovluq quruluşu

```
Backend/     ASP.NET Core API (Domain, Application, Infrastructure, Persistence, API, Tests)
Frontend/    React sayt; functions/ - Cloudflare Pages funksiyaları (API proxy, sitemap, link önizləməsi)
DEPLOY.md    canlıya çıxarma addımları (Neon, R2, Render, Cloudflare Pages)
docker-compose.yml   bütün sistemi bir kompüterdə işə salmaq üçün (PostgreSQL + API + nginx)
tools/SqlServerToPostgres   köhnə SQL Server məlumatını PostgreSQL-ə köçürən bir dəfəlik alət
```

Hər hissənin ətraflı təsviri öz README faylındadır: [Backend/README.md](Backend/README.md),
[Frontend/README.md](Frontend/README.md).

## Lokal işə salma

Lazım olanlar: [.NET 10 SDK](https://dotnet.microsoft.com/download), [Node.js 22](https://nodejs.org/),
PostgreSQL 16+ ([quraşdırma](https://www.postgresql.org/download/) və ya Docker).

**0. PostgreSQL** - ən asan yol Docker-dir (bir dəfə):

```
docker run -d --name arsaduragi-db -p 5432:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=arsaduragi -v arsaduragi-pg:/var/lib/postgresql/data postgres:17-alpine
```

`appsettings.Development.json` bu bazaya qoşulur (`Host=localhost;Database=arsaduragi;Username=postgres;Password=postgres`).
Başqa istifadəçi və ya parol istifadə edirsinizsə, onu user-secrets ilə dəyişin:
`dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Database=arsaduragi;Username=...;Password=..." --project ArsaDuragi.API`

**1. Backend** - bir dəfəlik gizli dəyərlər, sonra işə salma (baza avtomatik yaradılır):

```
cd Backend
dotnet user-secrets set "Jwt:Secret" "<ən azı 32 simvolluq təsadüfi açar>" --project ArsaDuragi.API
dotnet user-secrets set "Seed:AdminEmail" "<admin e-poçtu>" --project ArsaDuragi.API
dotnet user-secrets set "Seed:AdminPassword" "<admin şifrəsi>" --project ArsaDuragi.API
dotnet run --project ArsaDuragi.API
```

API: http://localhost:5080, Swagger: http://localhost:5080/swagger.
SMTP qurulmayıbsa, qeydiyyat kodları API-nin konsoluna yazılır (yalnız Development rejimində).

**2. Frontend** - başqa bir terminalda:

```
cd Frontend
npm ci
npm run dev
```

Sayt: http://localhost:5173 (`/api` sorğuları avtomatik olaraq backend-ə yönləndirilir).

**Docker ilə** (PostgreSQL + API + sayt birlikdə): `.env.example` faylını `.env` adı ilə köçürüb doldurun,
sonra `docker compose up -d --build`; sayt http://localhost:8080 ünvanında açılır.

## Testlər

```
cd Backend  && dotnet test
cd Frontend && npm run lint && npm test && npm run build
```

GitHub Actions hər push və pull request-də eyni yoxlamaları işlədir (`.github/workflows/ci.yml`).

## Bazada dəyişiklik (miqrasiya)

Model dəyişəndə yeni miqrasiya yaradılır (`Backend` qovluğunda; baza yalnız PostgreSQL-dir):

```
dotnet ef migrations add <Ad> --project ArsaDuragi.Persistence --startup-project ArsaDuragi.API --output-dir Migrations
```

Miqrasiyalar API başlayanda avtomatik tətbiq olunur (`Database:AutoMigrate`).

## İş qaydası

- `main` - canlı sayt; `dev` - inkişaf. Hər iş `dev`-dən açılan ayrıca branch-da görülür və pull request ilə
  `dev`-ə birləşdirilir; `dev` hazır olanda `main`-ə.
- Gizli dəyərlər (şifrələr, açarlar) heç vaxt repoya yazılmır: lokalda `user-secrets`, production-da Render və
  Cloudflare ayarları.

## Canlıya çıxarma

Addım-addım təlimat: [DEPLOY.md](DEPLOY.md).
