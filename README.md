# SkillMatrix

SkillMatrix is split into a React/Vite frontend and an Express/MongoDB backend.
The frontend sends API requests to the backend under `/api`.

## Run locally

1. Make sure MongoDB is reachable and configure `backend/.env` with the backend
   settings required by the app. In particular, set `MONGO_URI`, `JWT_SECRET`,
   `DEFAULT_ADMIN_EMAIL`, and `DEFAULT_ADMIN_PASSWORD`. See `backend/.env.example`.
   For email verification and password-reset messages:
   - **Recommended for Render / cloud hosting (HTTPS):** set
     `GOOGLE_SCRIPT_URL` (your `https://script.google.com/macros/s/.../exec`
     Web App URL) and/or `GOOGLE_SCRIPT_DEPLOYMENT_ID` (and optionally
     `GOOGLE_SCRIPT_SECRET`).
   - **Local SMTP fallback (when Google Apps Script vars are unset):** set
     `EMAIL_USER`, `EMAIL_PASS` (Google App Password), and `EMAIL_FROM` using
     the same Gmail address, for example `SkillMatrix <sender@gmail.com>`.
2. In one terminal:

   ```powershell
   cd backend
   npm install
   npm run dev
   ```

   The backend defaults to port `5000`; `http://localhost:5000/` is its health
   endpoint.
3. In a second terminal:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

   Vite defaults to `http://localhost:5173/`. The frontend API base is set in
   `frontend/.env` to `http://localhost:5000/api`. Copy
   `frontend/.env.example` if you need to recreate that local setting.

The backend seeds its system administrator from the two `DEFAULT_ADMIN_*`
settings at startup. Use those credentials on `/admin/login`; employee accounts
use `/login`.

## API areas

- `/api/auth`: employee registration, email verification, login, and password
  recovery.
- `/api/employees`: authenticated employee profile reads and updates.
- `/api/admin`: authenticated administrator dashboard, employee, project, and
  project-assignment operations.

Keep local `.env` files private; do not commit credentials or tokens.
