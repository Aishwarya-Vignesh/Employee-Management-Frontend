# Employee Management System — Frontend (React + Vite)

## Tech Stack
- React 18 + TypeScript
- Vite (build tool)
- Tailwind CSS (styling)
- Redux Toolkit (auth state)
- React Query / TanStack Query (server state)
- React Hook Form (forms)
- Recharts (charts)
- React Router v6 (routing)
- Axios (HTTP client)
- React Hot Toast (notifications)
- Lucide React (icons)

## Pages & Features

| Page | Features |
|------|----------|
| Login | JWT auth, role-based redirect, demo credentials auto-fill |
| Dashboard | Stats cards, bar chart, pie chart, attendance summary |
| Employees | List, search, filter, add/edit/view/delete, pagination |
| Departments | Card grid, add/edit/delete, employee count |
| Attendance | Check-in/out, my records, all records (admin/hr) |
| Leaves | Apply, approve/reject (admin/hr), summary stats |
| Payroll | Generate (admin), view slips, mark paid |
| Profile | View info, change password |

## Prerequisites
- Node.js >= 18
- Backend running on http://localhost:3001

## Setup & Run

### Step 1 — Install
```bash
cd frontend
npm install
```

### Step 2 — Run Development Server
```bash
npm run dev
```
App runs at: **http://localhost:5173**

### Step 3 — Build for Production
```bash
npm run build
npm run preview
```

## API Proxy
Vite proxies all `/api` requests to `http://localhost:3001`.
Make sure the backend is running before starting the frontend.

## Login Credentials (after seeding backend)
| Role | Email | Password |
|------|-------|----------|
| Admin | admin@company.com | Admin@123 |
| HR | hr@company.com | Hr@123 |
| Employee | john@company.com | John@123 |
