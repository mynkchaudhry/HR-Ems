# JFT Employee Management System

Three-portal employee management system with role-based access, approval workflow, and dynamic form builder.

## Quick start

```bash
npm install                  # root deps (concurrently)
npm run install:all          # installs backend + frontend deps
cp backend/.env.example backend/.env    # then set a real JWT_SECRET
npm run seed                 # first run only — creates super admin, prints temp password
npm start                    # backend (:4000) + frontend (:5173)
```

Visit http://localhost:5173 for the landing page.

The seed step prints the super admin's one-time password to the terminal. Save it. On first login you'll be forced to change it.

## URLs

- Public submit form: http://localhost:5173/submit
- Admin login: http://localhost:5173/login
- Admin dashboard (after login): http://localhost:5173/admin/dashboard

## Backup

Two things to back up:
- `backend/db/jft.db` — the entire database
- `backend/uploads/photos/` — employee photos

## Layout

- `backend/` — Express + better-sqlite3 API on :4000
- `frontend/` — Vite + React 18 on :5173 (proxies `/api/*` to backend)
