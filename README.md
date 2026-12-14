# 🍳 Recipe Sharing Platform — Backend API

Backend service for the **Recipe Sharing Platform**, built with **NestJS 12**, **TypeScript (ESM / NodeNext)**, **PostgreSQL 16 (Docker)**, and **Prisma 7 ORM**, following **Hexagonal Architecture (Ports & Adapters)**.

---

## 🛠️ Tech Stack

- **Framework:** NestJS 12 (`@nestjs/platform-express`, ESM / `NodeNext`)
- **Language:** TypeScript 6 (Node.js 24+)
- **Architecture:** Hexagonal Architecture (Ports & Adapters) + Rich Domain Entities
- **Database & ORM:** PostgreSQL 16 (via Docker Compose) + Prisma 7 (`@prisma/adapter-pg`)
- **API Documentation:** Swagger / OpenAPI (`@nestjs/swagger`)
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

Copy the example environment file:

```bash
# Windows PowerShell
Copy-Item .env.example .env

# macOS / Linux / Git Bash
cp .env.example .env
```

### 3. Generate Prisma Client

```bash
npm run db:generate
```

### 4. Start the API server

> **Database Connection:** `RecipeModule.ts` is wired to **PostgreSQL repositories via Prisma** (`RecipeRepository`, `UserRepository`, `CategoryRepository`, `BookmarkRepository`, `ReviewRepository`, `NotificationRepository`), so make sure Docker PostgreSQL is running (`npm run db:up`), migrated (`npm run db:migrate`), and seeded (`npm run db:seed`) before starting the API.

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

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `3000` | HTTP server port |
| `POSTGRES_USER` | `postgres` | PostgreSQL container username |
| `POSTGRES_PASSWORD` | `postgres` | PostgreSQL container password |
| `POSTGRES_DB` | `recipe_sharing_db` | PostgreSQL database name |
| `POSTGRES_PORT` | `5432` | Host port mapped to PostgreSQL `5432` |
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/recipe_sharing_db?schema=public` | Prisma connection string |

---

## 🐳 Docker & PostgreSQL (Prisma 7)

Make sure **Docker Desktop** is running, then run:

```bash
# 1. Start PostgreSQL 16 container in the background
npm run db:up

# 2. Create & apply the initial database migration (creates all 10 tables)
npm run db:migrate -- --name init

# 3. Seed sample data (Admin/Chef/User accounts, categories, tags, recipes, reviews, etc.)
npm run db:seed

# 4. (Optional) Open Prisma Studio in the browser to inspect tables
npm run db:studio
```

### Useful Docker & Prisma Commands

| Command | Description |
| :--- | :--- |
| `npm run db:up` | Start PostgreSQL container (`docker compose up -d`) |
| `npm run db:down` | Stop PostgreSQL container (keeps volume data) |
| `docker compose down -v` | Stop container and **wipe all database volume data** |
| `docker compose logs -f postgres` | Tail PostgreSQL container logs |
| `npx prisma validate` | Validate `prisma/schema.prisma` syntax & relations |
| `npm run db:generate` | Regenerate Prisma Client into `src/generated/prisma` |
| `npm run db:migrate -- --name <name>` | Create & apply a new schema migration |
| `npm run db:seed` | Seed sample data (`prisma/seed.ts`, safe to re-run) |
| `npm run db:studio` | Launch Prisma Studio GUI |

### Database Schema Overview (`prisma/schema.prisma`)

All database tables & columns use PostgreSQL `snake_case` via `@map` / `@@map`:

| Table | Purpose & Key Constraints |
| :--- | :--- |
| `users` | Accounts, profile (`avatar_url`, `bio`), RBAC `role`, soft delete (`status`, `deleted_at`); unique `email` & `username` |
| `recipes` | Core recipe data, unique `slug`, `difficulty`, `region`, `status`, `view_count`, soft delete; indexed for multi-criteria filtering |
| `recipe_ingredients` | Structured ingredients (`name`, `amount`, `unit`) linked `1-N` to `recipes` (`CASCADE`) |
| `recipe_steps` | Ordered step-by-step instructions (`step_number`, `instruction`, `image_url`); unique `(recipe_id, step_number)` |
| `categories` & `tags` | Taxonomy tables linked `N-N` with `recipes` for landing page filters |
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
                    └─▶ Outbound Port       (ports/out/<feature>/I*Repository.ts)
                          └─▶ Outbound Adapter (adapters/out/persistence/*Repository.ts)
```

### Project Directory Layout

```text
recipe_sharing_be/
├── docker-compose.yml            # PostgreSQL 16 Docker service
├── prisma.config.ts              # Prisma 7 datasource & migration config
├── prisma/
│   └── schema.prisma             # 10-table PostgreSQL schema
└── src/
    ├── main.ts                   # NestJS bootstrap + Swagger setup (/api/docs)
    ├── app.module.ts             # Root module
    ├── generated/prisma/         # Auto-generated Prisma Client (gitignored)
    ├── shared/prisma/
    │   └── PrismaService.ts      # NestJS PrismaClient wrapper (@prisma/adapter-pg)
    └── modules/recipes/
        ├── RecipeModule.ts       # DI wiring (binds ports to adapters)
        ├── domain/               # Pure TypeScript entities, enums, exceptions
        │   ├── entities/         # recipe/, user/, bookmark/, review/, notification/
        │   ├── enums/
        │   └── exceptions/
        ├── ports/
        │   ├── in/               # I*Service.ts & granular I*UseCase.ts contracts
        │   └── out/              # I*Repository.ts contracts
        ├── application/          # *Service.ts implementations + unit specs
        └── adapters/
            ├── in/web/           # *Controller.ts + Swagger DTOs
            └── out/persistence/  # *Repository.ts (PostgreSQL via Prisma)
```

### Naming Conventions (C# PascalCase Style)

- **Every module file** uses **PascalCase** matching its primary exported symbol:
  - **Port Interfaces (`I` prefix):** `IRecipeService.ts`, `ICreateRecipeUseCase.ts`, `IRecipeRepository.ts`, `IUserRepository.ts`, etc.
  - **Domain & Concrete Classes (no `I` prefix):** `Recipe.ts`, `RecipeDifficulty.ts`, `RecipeNotFoundException.ts`, `RecipeService.ts`, `RecipeRepository.ts`, `RecipeController.ts`, `CreateRecipeDto.ts`, `RecipeModule.ts`.
  - **Unit Tests:** `<ClassName>.spec.ts` (e.g., `Recipe.spec.ts`, `RecipeService.spec.ts`).
- **Dependency Inversion:** Controllers inject inbound `I*Service` interfaces via `Symbol` tokens (`RECIPE_SERVICE_PORT`, `USER_SERVICE_PORT`, etc.), never concrete service classes.
- **ESM Imports:** Relative TypeScript imports end with `.js` (required by `moduleResolution: "nodenext"`).

---

## 🌐 API Endpoints Overview

Interactive documentation and live request testing are available at **`http://localhost:3000/api/docs`**.

| Tag | Base Path | Key Endpoints |
| :--- | :--- | :--- |
| **recipes** | `/recipes` | `POST /`, `GET /`, `GET /search` (filters + pagination), `GET /top`, `GET /slug/:slug`, `GET /:id`, `PATCH /:id` (metadata), `PATCH /:id/publish\|hide\|draft\|restore`, `DELETE /:id` |
| **recipe-ingredients** | `/recipes/:recipeId/ingredients` | `GET /`, `POST /`, `PATCH /:id`, `DELETE /:id` |
| **recipe-steps** | `/recipes/:recipeId/steps` | `GET /`, `POST /` (auto `stepNumber`), `PATCH /reorder`, `PATCH /:id`, `DELETE /:id` |
| **categories** | `/categories` | `POST /`, `GET /`, `GET /slug/:slug`, `GET /:id`, `PATCH /:id`, `DELETE /:id` |
| **tags** | `/tags` | `POST /`, `GET /`, `GET /slug/:slug`, `GET /:id`, `PATCH /:id`, `DELETE /:id` |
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
npm run test           # Run all unit tests
npm run test:watch     # Run unit tests in watch mode
npm run test:cov       # Run unit tests with coverage report
npm run test:e2e       # Run end-to-end tests

# Linting & Formatting
npm run lint           # Type-aware Oxlint across src/ and test/
npm run format         # Format code with Prettier
```

---

## 🗺️ Current Status & Roadmap

- [x] Core Domain Entities, Enums & Exceptions (`Recipe`, `Category`, `User`, `Bookmark`, `Review`, `Notification`)
- [x] Inbound/Outbound Ports, Application Services & Swagger REST Controllers
- [x] Docker PostgreSQL 16 + Prisma 7 Schema, `PrismaService`, `*Repository` adapters & Seeder (`prisma/seed.ts`)
- [ ] Authentication & RBAC (JWT, `bcrypt`, `@Roles()`, Google OAuth)
- [ ] Cloudinary Media Upload Adapter (`IMediaStorage`)
- [ ] Context-Aware AI Chef Assistant (`IAiChefService` + Gemini API + Token Logging)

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
