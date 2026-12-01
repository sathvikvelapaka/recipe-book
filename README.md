# Recipe Book – Full-Stack Application

A digital recipe book built for Delkurs 4. Visitors can browse recipes, filter by category, and view recipe details. Authenticated users can create, edit, and delete **their own** recipes.

## Live application

- **Frontend:** https://recipe-book-frontend-eta-amber.vercel.app
- **Backend health check:** https://recipe-book-backend-production-51711336.up.railway.app/api/health
- **Public recipes API:** https://recipe-book-backend-production-51711336.up.railway.app/api/recipes

## Features

**Public visitors** can view all recipes, filter by Breakfast / Dinner / Dessert, and open individual recipe details.

**Authenticated users** can register, log in, log out, create recipes, and edit or delete only recipes they own. Each recipe contains a title, description, ingredients, cooking instructions, cooking time (minutes), and category.

## Technologies

| Component         | Technology                                                          |
| ----------------- | ------------------------------------------------------------------- |
| Frontend          | React, Vite, Axios                                                  |
| Backend           | Node.js, Express, `pg`                                              |
| Database          | PostgreSQL                                                          |
| Authentication    | Firebase Authentication (frontend) and Firebase Admin SDK (backend) |
| Local development | Docker, Docker Compose, pgAdmin                                     |
| Deployment        | Vercel (frontend), Railway (backend + PostgreSQL)                   |
| Version control   | Git and GitHub                                                      |

## Project structure

```text
recipe-book/
├── backend/                 # Express API, Firebase Admin, Dockerfile
├── frontend/                # React/Vite, Firebase client, Dockerfile
├── database/
│   ├── schema.sql           # SQL table definition for fresh local setups
│   └── seed.sql             # Optional public sample recipe
├── docker-compose.yml      # db, pgadmin, backend, frontend
├── .env.example             # Example environment settings for Compose
└── README.md
```

## Run locally with Docker (Windows PowerShell)

**Requirements:** Git and Docker Desktop. A Firebase project with Email/Password sign-in enabled is needed to test registration/login and protected CRUD operations. You must provide your own Firebase configuration and Firebase Admin service-account values.

1. Clone the repository and enter its folder:

   ```powershell
   git clone https://github.com/AlenMiftar/recipe-book.git
   cd recipe-book
   ```

2. **(Optional for public browsing; required for Firebase login/CRUD)** Create local environment files from the examples:

   ```powershell
   Copy-Item .env.example .env
   Copy-Item .\backend\.env.example .\backend\.env
   Copy-Item .\frontend\.env.example .\frontend\.env
   ```

   `docker-compose.yml` includes local default values so you can start the stack and browse public recipes without `.env` files. To enable user registration/login and protected CRUD operations, fill in the Firebase values in `backend/.env` (Firebase Admin service account) and `frontend/.env` (Firebase web app). Keep these `.env` files **out of Git**. The sample PostgreSQL and pgAdmin passwords are for local development only. If you change the PostgreSQL password in the root `.env`, update the local `DATABASE_URL` in `backend/.env` as well. If a database volume was previously initialized, changing the environment variable alone does not reset its existing database password.
   - `frontend/.env`: `VITE_API_URL=http://localhost:5001` for local Docker development.
   - `backend/.env`: `CLIENT_URL=http://localhost:5173` to permit local browser requests.
   - `backend/.env`: use the private Firebase service-account values only on the server. Keep `FIREBASE_PRIVATE_KEY` intact, including its PEM header/footer and line breaks (`\n` when encoded as a single line).

3. Start all four Docker services from the repository root:

   ```powershell
   docker compose up -d --build
   docker compose ps
   ```

4. **Database initialization:** On a fresh database volume, `docker-compose.yml` automatically runs `database/schema.sql` and `database/seed.sql` on first startup. If you are reusing an older database volume without the `recipes` table, run them manually from the repository root:

   ```powershell
   Get-Content .\database\schema.sql -Raw | docker compose exec -T db psql -v ON_ERROR_STOP=1 -U recipe_user -d recipe_book
   Get-Content .\database\seed.sql -Raw | docker compose exec -T db psql -v ON_ERROR_STOP=1 -U recipe_user -d recipe_book
   ```

   The SQL schema is also usable through pgAdmin's Query Tool. It does **not** need to run again after each restart; PostgreSQL data is kept in a named Docker volume.

5. Open:

   | Service          | Local URL                         |
   | ---------------- | --------------------------------- |
   | React frontend   | http://localhost:5173             |
   | Express API      | http://localhost:5001/api/health  |
   | Recipes endpoint | http://localhost:5001/api/recipes |
   | pgAdmin          | http://localhost:5050             |

   Sign in to pgAdmin using the root `.env` values `PGADMIN_EMAIL` / `PGADMIN_PASSWORD`. Register PostgreSQL with host `db`, port `5432`, maintenance database `recipe_book`, username `recipe_user` and the password from the root `.env`.

6. Stop the local environment without deleting your database volume:

   ```powershell
   docker compose down
   ```

   **Do not run `docker compose down -v`** unless you intentionally want to erase the local PostgreSQL volume.

## How to use the application

1. Visit the live frontend (or open http://localhost:5173 locally).
2. Without logging in, explore **All Recipes**, select a category, and use **View Details** to see ingredients, instructions, and cooking time.
3. Click **Register** to create an account or **Login** to access an existing Firebase account.
4. Click **Add New Recipe**, fill in all fields, and choose Breakfast, Dinner, or Dessert.
5. Open one of your recipes and use **Edit Recipe** or **Delete Recipe**.
6. Use **Logout** to end your session. Recipes can still be browsed publicly.

Only the recipe owner sees the edit/delete controls. More importantly, the backend verifies the Firebase ID token and checks ownership in PostgreSQL before updates or deletions. The sample recipe with `owner_uid = 'demo-seed'` is public but is not owned by a normal Firebase account.

## REST API

| Method | Endpoint                          | Access                  | Purpose            |
| ------ | --------------------------------- | ----------------------- | ------------------ |
| GET    | `/api/health`                     | Public                  | Health check       |
| GET    | `/api/recipes`                    | Public                  | List recipes       |
| GET    | `/api/recipes?category=Breakfast` | Public                  | Filter by category |
| GET    | `/api/recipes/:id`                | Public                  | Recipe details     |
| POST   | `/api/recipes`                    | Firebase login required | Create recipe      |
| PUT    | `/api/recipes/:id`                | Owner only              | Update recipe      |
| DELETE | `/api/recipes/:id`                | Owner only              | Delete recipe      |

For authenticated requests, send `Authorization: Bearer <Firebase ID token>`. The frontend obtains this token from the authenticated Firebase user. The server sets `owner_uid` from the **verified token**, never from an untrusted client field.

## Deployment architecture

- **Vercel:** React/Vite frontend built from the `frontend/` directory. `VITE_API_URL` is the Railway backend base URL (no trailing `/api`). Set the `VITE_FIREBASE_*` variables using the Firebase web app's configuration.
- **Railway:** Express backend deployed from the `backend/` directory using `backend/Dockerfile`. The service uses the Railway PostgreSQL `DATABASE_URL` reference, Firebase Admin credentials, and `CLIENT_URL` set to the exact Vercel production origin.
- **Railway PostgreSQL:** Hosted production database. Initialize `recipes` with `database/schema.sql` for a new environment; it is separate from local Docker PostgreSQL.
- **Firebase Console:** Enable Email/Password Authentication and configure relevant Authorized Domains for the deployed frontend.

Production secrets belong in the host's environment settings, not in GitHub or `VITE_` variables. Local pgAdmin is not deployed to production.
