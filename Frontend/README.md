# ArsaDuragi Frontend

React 19 + Vite + Tailwind CSS 4 ilə yazılmış istifadəçi interfeysi. Bütün məlumatlar `Backend/` qovluğundakı ASP.NET Core API-dən gəlir.

## Quraşdırma və işə salma

```bash
npm ci
npm run dev      # http://localhost:5173
```

Development zamanı Vite `/api` sorğularını `http://localhost:5080` ünvanına yönləndirir (`vite.config.js`). Əvvəlcə backend-i işə salın (`Backend/README.md`).

## Skriptlər

| Komanda | Təsvir |
|---|---|
| `npm run dev` | Development serveri |
| `npm run build` | Production build (`dist/`) |
| `npm run preview` | Build nəticəsini yerli olaraq açır |
| `npm run lint` | Oxlint yoxlaması |

## Mühit dəyişənləri

`.env.example` faylını `.env.local` adı ilə kopyalayın. Production-da `VITE_API_BASE_URL` API-nin ictimai ünvanı olmalıdır və saytın ünvanı backend-də `Cors:AllowedOrigins` siyahısına əlavə edilməlidir.

## Qovluq strukturu

| Qovluq | Məzmun |
|---|---|
| `src/pages/` | Səhifələr (`admin/` – idarəetmə paneli) |
| `src/components/` | Təkrar istifadə olunan komponentlər |
| `src/layout/` | Navbar, Footer, ümumi layout |
| `src/services/api.js` | API müştərisi, sessiya və tokenlərin yenilənməsi |
| `src/i18n/` | Tərcümələr (az, tr, en, de, es, ru) |
| `src/context/` | Favoritlər konteksti |
| `src/utils/` | Kiçik köməkçi funksiyalar |

## Qeydlər

- İlanların axtarışı, filtrlənməsi, sıralanması və səhifələnməsi serverdə aparılır (`GET /api/properties`).
- Elan etiketləri (imar, yol, infrastruktur) API-nin `*Code` sahələrinə görə seçilmiş dilə tərcümə olunur (`src/i18n/listingTranslations.js`).
- Admin paneli də 6 dildə işləyir: mətnlər kodda türkcə yazılır və açar kimi istifadə olunur (`L("Yeni İlan")`), digər dillər `src/i18n/adminTranslations.js`-dədir. `npm test` hər mətnin bütün dillərdə olduğunu yoxlayır.
- Refresh token HttpOnly cookie-də saxlanılır; `localStorage`-da yalnız access token və istifadəçi məlumatı olur.

## Testlər

```bash
npm test
```

## Docker

Kök qovluqdakı `docker-compose.yml` SQL Server, API və nginx-də saytı birlikdə işə salır (`.env.example` → `.env`).
