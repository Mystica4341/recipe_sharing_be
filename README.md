# 🍳 Recipe Sharing Platform — Backend API

Backend service for the **Recipe Sharing Platform**, built with **NestJS 12**, **TypeScript (ESM / NodeNext)**, **PostgreSQL 16 (Docker)**, and **Prisma 7 ORM**, following **Hexagonal Architecture (Ports & Adapters)**.

---

## 🛠️ Tech Stack

- **Framework:** NestJS 12 (`@nestjs/platform-express`, ESM / `NodeNext`)
- **Language:** TypeScript 6 (Node.js 24+)
- **Architecture:** Hexagonal Architecture (Ports & Adapters) + Rich Domain Entities
- **Database & ORM:** PostgreSQL 16 (via Docker Compose) + Prisma 7 (`@prisma/adapter-pg`, `unaccent` extension)
- **Auth & Security:** JWT Bearer (`jsonwebtoken`), `bcryptjs`, Role/Ownership Guards, Google OAuth 2.0 (`google-auth-library`)
- **Media Storage:** Cloudinary (`cloudinary` + `multer` memory storage) with automatic managed-asset cleanup
- **API Documentation:** Swagger / OpenAPI (`@nestjs/swagger` with Bearer Auth)
- **Testing:** Vitest (`vitest`, Supertest)
- **Linting & Formatting:** Oxlint (type-aware) & Prettier

---

## 📋 Prerequisites

- **Node.js** `>= 22.x` (Node 24 recommended) and **npm**
- **Docker Desktop** (required to run the local PostgreSQL 16 container)

---

## 🚀 Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy the example environment file and fill in your local credentials:

```bash
# Windows PowerShell
Copy-Item .env.example .env

# macOS / Linux / Git Bash
cp .env.example .env
```

### 3. Start PostgreSQL, migrate, generate Prisma Client, and seed

```bash
npm run db:up
npm run db:generate
npx prisma migrate deploy
npm run db:seed
```

> **Seeded Test Accounts** (default password: `Pa$$w0rd`):
> - **Admin:** `admin` (`admin@recipesharing.dev`)
> - **Chef:** `cheflan` (`chef.lan@recipesharing.dev`)
> - **User:** `foodieminh` (`foodie.minh@recipesharing.dev`)

### 4. Start the API server

```bash
# Development (watch mode)
npm run start:dev
```

Once running:
- **API Base URL:** `http://localhost:3000`
- **Swagger UI:** `http://localhost:3000/api/docs`

---

## 🔐 Environment Variables

Defined in [`.env.example`](.env.example) (copy to `.env`; `.env` is excluded from Git):

| Variable | Default / Example | Description |
| :--- | :--- | :--- |
| `PORT` | `3000` | HTTP server port |
| `POSTGRES_USER` | `postgres` | PostgreSQL container username |
| `POSTGRES_PASSWORD` | `postgres` | PostgreSQL container password |
| `POSTGRES_DB` | `recipe_sharing_db` | PostgreSQL database name |
| `POSTGRES_PORT` | `5432` | Host port mapped to PostgreSQL `5432` |
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/recipe_sharing_db?schema=public` | Prisma connection string |
| `JWT_SECRET` | *(change in prod)* | Secret key used to sign & verify JWT access tokens |
| `JWT_EXPIRES_IN` | `7d` | Access token expiration duration |
| `GOOGLE_CLIENT_ID` | *(optional)* | Google OAuth 2.0 Web Client ID for `POST /auth/google` |
| `CLOUDINARY_CLOUD_NAME` | *(optional)* | Cloudinary cloud name for managed image uploads & cleanup |
| `CLOUDINARY_API_KEY` | *(optional)* | Cloudinary API key (Root key or upload/delete-enabled key) |
| `CLOUDINARY_API_SECRET` | *(optional)* | Cloudinary API secret |

---

## 🐳 Docker & PostgreSQL (Prisma 7)

Make sure **Docker Desktop** is running, then use the helper scripts:

| Command | Description |
| :--- | :--- |
| `npm run db:up` | Start PostgreSQL container (`docker compose up -d`) |
| `npm run db:down` | Stop PostgreSQL container (keeps volume data) |
| `docker compose down -v` | Stop container and **wipe all database volume data** |
| `docker compose logs -f postgres` | Tail PostgreSQL container logs |
| `npx prisma validate` | Validate `prisma/schema.prisma` syntax & relations |
| `npm run db:generate` | Regenerate Prisma Client into `src/generated/prisma` |
| `npx prisma migrate deploy` | Apply all pending migrations to the database |
| `npm run db:migrate -- --name <name>` | Create & apply a new schema migration |
| `npm run db:seed` | Seed sample data (`prisma/seed.ts` — 3 users, 6 categories, 8 tags, 34 dictionary ingredients, 13 recipes) |
| `npm run db:studio` | Launch Prisma Studio GUI |

### Database Schema Overview (`prisma/schema.prisma` — 11 Tables)

All database tables & columns use PostgreSQL `snake_case` via `@map` / `@@map`, with the `unaccent` extension enabled for Vietnamese accent-insensitive search:

| Table | Purpose & Key Constraints |
| :--- | :--- |
| `users` | Accounts, profile (`avatar_url`, `bio`, `phone_number`), RBAC `role`, soft delete (`status`, `deleted_at`); unique `email` & `username` |
| `recipes` | Core recipe data, unique `slug`, `difficulty`, `region`, `status`, `view_count`, soft delete; indexed for multi-criteria filtering |
| `recipe_ingredients` | Structured ingredients (`name`, `amount`, `unit`) linked `1-N` to `recipes` (`CASCADE`) |
| `recipe_steps` | Ordered step-by-step instructions (`step_number`, optional `step_label` e.g. `3.1`/`3.a`, `instruction`, `image_url`); unique `(recipe_id, step_number)` |
| `categories` & `tags` | Taxonomy tables linked `N-N` with `recipes` for landing page filters |
| `ingredient_dictionary` | Master ingredient catalog (`name`, `slug`, `category`, `default_unit`) powering autocomplete & default units |
| `bookmarks` | Personal cookbook (`user_id`, `recipe_id`, optional `note`); unique `(user_id, recipe_id)` |
| `reviews` | 1–5 star ratings & comments with moderation `status` & soft delete; unique `(user_id, recipe_id)` |
| `notifications` | In-app notifications (`type`, `title`, `message`, `reference_id`, `is_read`, `read_at`) |
| `ai_token_logs` | Tracks AI Chef model & token consumption (`prompt_tokens`, `completion_tokens`, `total_tokens`) |

---

## 🧭 Architecture & Naming Conventions

The backend uses **Hexagonal Architecture (Ports & Adapters)** inside `src/modules/recipes/`:

```text
HTTP Request
  └─▶ Inbound Adapter   (adapters/in/web/*Controller.ts + DTOs)
        └─▶ Inbound Port      (ports/in/<feature>/I*Service.ts & I*UseCase.ts)
              └─▶ Application Service (application/*Service.ts)
                    ├─▶ Domain Core         (domain/entities, enums, exceptions)
                    └─▶ Outbound Port       (ports/out/<feature>/I*Repository.ts | IMediaStorage | ...)
                          └─▶ Outbound Adapter (adapters/out/persistence|security|storage/*)
```

### Naming Conventions (C# PascalCase Style)

- **Every module file** uses **PascalCase** matching its primary exported symbol:
  - **Port Interfaces (`I` prefix):** `IRecipeService.ts`, `IIngredientDictionaryService.ts`, `IAnalyticsService.ts`, `IMediaService.ts`, `IRecipeRepository.ts`, etc.
  - **Domain & Concrete Classes (no `I` prefix):** `Recipe.ts`, `IngredientDictionaryItem.ts`, `RecipeService.ts`, `RecipeRepository.ts`, `RecipeController.ts`, `RecipeModule.ts`.
  - **Unit Tests:** `<ClassName>.spec.ts` (e.g., `Recipe.spec.ts`, `MediaService.spec.ts`).
- **Dependency Inversion:** Controllers inject inbound `I*Service` interfaces via `Symbol` tokens (`RECIPE_SERVICE_PORT`, `AUTH_SERVICE_PORT`, etc.), never concrete service classes.
- **ESM Imports:** Relative TypeScript imports end with `.js` (required by `moduleResolution: "nodenext"`).

---

## 🌐 API Endpoints Overview (13 Groups)

Interactive documentation and live Bearer Auth testing are available at **`http://localhost:3000/api/docs`**.

| Tag | Base Path | Key Endpoints |
| :--- | :--- | :--- |
| **auth** | `/auth` | `POST /register`, `POST /login`, `POST /google`, `PATCH /password`, `GET /me` |
| **media** | `/media` | `POST /upload?folder=avatars\|recipes\|steps`, `DELETE /?publicId=...` |
| **recipes** | `/recipes` | `POST /`, `GET /`, `GET /search` (accent-insensitive + multi-criteria + `authorId` + pagination), `GET /top`, `GET /slug/:slug`, `GET /:id`, `PATCH /:id`, `PATCH /:id/publish\|hide\|draft\|restore`, `DELETE /:id` |
| **recipe-ingredients** | `/recipes/:recipeId/ingredients` | `GET /`, `POST /`, `PATCH /:id`, `DELETE /:id` |
| **recipe-steps** | `/recipes/:recipeId/steps` | `GET /`, `POST /` (auto `stepNumber` + optional `stepLabel`), `PATCH /reorder`, `PATCH /:id`, `DELETE /:id` |
| **categories** | `/categories` | `POST /`, `GET /`, `GET /slug/:slug`, `GET /:id`, `PATCH /:id`, `DELETE /:id` |
| **tags** | `/tags` | `POST /`, `GET /`, `GET /slug/:slug`, `GET /:id`, `PATCH /:id`, `DELETE /:id` |
| **ingredients** | `/ingredients` | `GET /?q=&category=&limit=` (accent-insensitive public autocomplete), `POST /`, `PATCH /:id`, `DELETE /:id` (Admin) |
| **analytics** | `/analytics` | `GET /dashboard?range=7d\|30d\|all` (Top 5 Viewed, Top 5 Bookmarked, live `ai_token_logs` metrics & daily series) |
| **users** | `/users` | `POST /`, `GET /`, `GET /:id`, `PATCH /:id/profile\|avatar\|role\|ban\|unban\|restore`, `DELETE /:id` |
| **bookmarks** | `/bookmarks` | `POST /`, `GET /user/:userId`, `GET /recipe/:recipeId/count`, `GET /check`, `GET /:id`, `PATCH /:id/note`, `DELETE /:id`, `DELETE /` |
| **reviews** | `/reviews` | `POST /`, `GET /recipe/:recipeId`, `GET /recipe/:recipeId/summary`, `GET /user/:userId`, `GET /:id`, `PATCH /:id`, `PATCH /:id/hide\|show\|restore`, `DELETE /:id` |
| **notifications** | `/notifications` | `POST /`, `POST /broadcast`, `GET /user/:userId`, `GET /user/:userId/unread-count`, `PATCH /user/:userId/read-all`, `GET /:id`, `PATCH /:id/read\|unread`, `DELETE /:id` |

---

## 🧪 Running, Testing & Code Quality

```bash
# Development & Production
npm run start          # Start NestJS once
npm run start:dev      # Watch mode
npm run start:debug    # Debug + watch mode
npm run build          # Compile TypeScript to dist/
npm run start:prod     # Run compiled production build (node dist/main)

# Tests (Vitest)
npm run test           # Run all unit tests (89 tests across 22 files)
npm run test:watch     # Run unit tests in watch mode
npm run test:cov       # Run unit tests with coverage report
npm run test:e2e       # Run live PostgreSQL + Cloudinary E2E tests (8 tests)

# Linting & Formatting
npm run lint           # Type-aware Oxlint across src/ and test/
npm run format         # Format code with Prettier
```

---

## 🗺️ Current Status & Roadmap

- [x] Core Domain Entities, Enums & Exceptions (`Recipe`, `Category`, `Tag`, `IngredientDictionaryItem`, `User`, `Bookmark`, `Review`, `Notification`)
- [x] Inbound/Outbound Ports, Application Services & Swagger REST Controllers
- [x] Docker PostgreSQL 16 + Prisma 7 Schema, `PrismaService`, `*Repository` adapters & Seeder (`prisma/seed.ts`)
- [x] Authentication & RBAC (JWT, `bcrypt`, `@Roles()`, Ownership checks, Google OAuth 2.0, Change Password)
- [x] Cloudinary Media Upload Adapter (`IMediaStorage`) + Automatic Managed-Asset Cleanup
- [x] Master Ingredient Dictionary, Accent-Insensitive Vietnamese Search, Analytics Dashboard & Event-Driven Auto Notifications
- [ ] Context-Aware AI Chef Assistant (`IAiChefService` + Google Gemini API + Live Token Logging)

---

## 📝 Changelog

All notable changes to the backend service are documented below in [Keep a Changelog](https://keepachangelog.com/) format.

### [v0.6.0] — 2026-12-23
#### Added
- `MediaService.extractManagedPublicId()` and `IMediaService.deleteImageByUrl()` to safely identify and clean up Cloudinary assets under the configured cloud's `recipe-sharing/{avatars|recipes|steps}/` folders while ignoring external URLs (Unsplash, Google OAuth, demo links).
- Automatic best-effort cleanup of replaced or removed Cloudinary images in `UserService` (`updateAvatar`, `updateProfile`), `RecipeService` (`update`), and `RecipeStepService` (`update`, `delete`).
- Unit tests in `MediaService.spec.ts` verifying managed vs. external URL filtering.
#### Changed
- Soft-deleting recipes or users intentionally retains Cloudinary media so restoring soft-deleted records preserves their original images.

### [v0.5.0] — 2026-12-23
#### Added
- **Author Attribution & Filtering:** Enriched `Recipe` and `RecipeResponseDto` with `author` summary (`id`, `displayName`, `username`, `avatarUrl`, `role`) and added `authorId` query filtering to `GET /recipes/search`.
- **Master Ingredient Dictionary:** Added `IngredientDictionary` Prisma model + migration, seeded 34 culinary ingredients, and built hexagonal `IngredientDictionaryController` (`/ingredients`), `IngredientDictionaryService`, and accent-insensitive `IngredientDictionaryRepository`.
- **Analytics Dashboard API:** Built hexagonal `AnalyticsController` (`GET /analytics/dashboard?range=7d|30d|all`), `AnalyticsService`, and `AnalyticsRepository` returning Top 5 Viewed, Top 5 Bookmarked (timeframe-filtered), and live `ai_token_logs` aggregates + daily usage series.
- **Event-Driven Auto Notifications:** Automatic in-app notifications on `NEW_REVIEW` (to recipe author), `REVIEW_MODERATED` (on hide/show), and `ACCOUNT_STATUS` (on ban/unban/role change) inside `ReviewService` and `UserService`.
- Unit & live API E2E tests covering `IngredientDictionaryService`, `AnalyticsService`, and automatic notification triggers.

### [v0.4.0] — 2026-12-20
#### Added
- PostgreSQL `unaccent` migration (`enable_unaccent`) and Vietnamese `đ`/`Đ`-aware accent-insensitive keyword search across recipe titles, descriptions, regions, ingredients, categories, and tags.
- Computed `averageRating` and `reviewCount` from visible reviews directly on `Recipe` / `RecipeResponseDto`.
- Optional `stepLabel` column on `recipe_steps` (e.g., `3.1`, `3.2`, `3.a`) for structured sub-steps.
- Expanded `prisma/seed.ts` with 10 famous Asian & European dishes (13 recipes total) using verified food photography.
#### Fixed
- Replaced raw internal UUIDs in `ReviewAlreadyExistsException` with a human-friendly duplicate review message.
- Removed dead placeholder `videoUrl` from seeded `Phở Bò Hà Nội`.

### [v0.3.0] — 2026-12-20
#### Added
- Real JWT + `bcrypt` authentication (`AuthController`, `AuthService`, `JwtTokenProvider`, `BcryptPasswordHasher`), Google OAuth 2.0 ID token verification (`POST /auth/google`), and `PATCH /auth/password`.
- `JwtAuthGuard`, `OptionalJwtAuthGuard`, `RolesGuard`, `@Roles()`, and `@CurrentUser()` guards/decorators applied across all controllers, plus Swagger Bearer Auth.
- Hexagonal Cloudinary media module (`MediaController`, `MediaService`, `CloudinaryMediaStorage`) with MIME/5MB validation and `f_auto,q_auto` delivery URLs.
- Enriched `authorName` on review responses and bcrypt-hashed seeded passwords (`Pa$$w0rd`).

### [v0.2.0] — 2026-12-19
#### Added
- Docker Compose PostgreSQL 16 service, Prisma 7 schema (`prisma/schema.prisma`), `PrismaService`, and idempotent `prisma/seed.ts`.
- Dedicated `RecipeIngredientController` & `RecipeStepController` sub-APIs (including step reordering) with automatic aggregate hydration on recipe reads.
#### Changed
- Migrated all repositories to PostgreSQL via Prisma and removed legacy `InMemory*` repositories.

### [v0.1.0] — 2026-11-16
#### Added
- Initial NestJS Hexagonal Architecture scaffold with unified C# PascalCase file naming and Symbol DI tokens.
- Core domain entities, services, controllers, and Swagger docs for `Recipe`, `Category`, `Tag`, `User`, `Bookmark`, `Review`, and `Notification`.

---

## 🔧 Troubleshooting

- **`docker` command not found / cannot connect to Docker daemon**
  - Install and launch **Docker Desktop** before running `npm run db:up`. Verify with `docker info`.
- **Port `5432` is already in use**
  - If you have a local PostgreSQL service running on `5432`, change `POSTGRES_PORT=5433` in `.env` and update `DATABASE_URL` to use `localhost:5433`, then rerun `npm run db:up`.
- **Cannot find module `../../generated/prisma/client.js`**
  - Run `npm run db:generate` to regenerate the Prisma Client into `src/generated/prisma` (this folder is gitignored on fresh clones).
- **`DATABASE_URL environment variable is not set`**
  - Ensure `.env` exists in `recipe_sharing_be/` (copied from `.env.example`) and contains a valid `DATABASE_URL`.
