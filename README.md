# SkillMatrix

SkillMatrix is split into a React/Vite frontend and an Express/MongoDB backend.
The frontend sends API requests to the backend under `/api`.

## Run locally

1. Make sure MongoDB is reachable and configure `backend/.env` with the backend
   settings required by the app. In particular, set `MONGO_URI`, `JWT_SECRET`,
   `DEFAULT_ADMIN_EMAIL`, and `DEFAULT_ADMIN_PASSWORD`. Email verification and
   password-reset messages require `EMAIL_USER`, `EMAIL_PASS`, and `EMAIL_FROM`.
   Configure `EMAIL_USER` as the Gmail account that sends mail, `EMAIL_PASS` as
   its Google App Password, and `EMAIL_FROM` with the same address, for example
   `SkillMatrix <sender@gmail.com>`. The Gmail account must have 2-Step
   Verification enabled to create an App Password.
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
