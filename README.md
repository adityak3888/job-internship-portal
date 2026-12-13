# HireTrack: Job & Internship Portal

React (Vite) + Tailwind frontend, Express REST API, MongoDB with Mongoose, JWT authentication with role-based access control.

## Features

| Role | Can do |
|---|---|
| Visitor | Search and filter jobs, view job details |
| Candidate | Register, edit profile, apply with a resume link, track status, withdraw |
| Employer | Company profile, post/edit/close/delete jobs, review applicants, change status |
| Admin | Portal stats, suspend or delete users, hide or delete jobs |

All signed-in users get in-app notifications (refreshed every 30 seconds) and can change their password. Forgot/reset password is included.

## Requirements

- Node.js 20.19+ (or 22.12+)
- MongoDB: a local server, or a free MongoDB Atlas cluster

## Run it locally

**1. API**
```bash
cd server
npm install
cp .env.example .env    # set MONGO_URI and JWT_SECRET
npm run seed            # demo data. WARNING: deletes existing data in that database
npm run dev             # http://localhost:5000
```

**2. Frontend** (second terminal)
```bash
cd client
npm install
npm run dev             # http://localhost:5173
```

The dev server forwards `/api` to port 5000, so the client needs no `.env`.

### Demo accounts (password `Password123!`)

| Role | Email |
|---|---|
| Admin | admin@portal.test |
| Employer | hr@acme.test, jobs@globex.test |
| Candidate | asha@student.test, ravi@student.test |

## Deploy (single server)

1. `cd client && npm install && npm run build`
2. In `server/.env` set `NODE_ENV=production`, your `MONGO_URI`, a long random `JWT_SECRET`, and `CLIENT_URL` to your site's address.
3. `cd server && npm install --omit=dev && npm start`. Express serves the API and the built React app.
4. Create the first admin (does not delete data):
   ```bash
   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a-long-password' npm run seed -- --admin
   ```
5. Put it behind an HTTPS reverse proxy. Production mode trusts one proxy hop for client IPs.

To host the frontend separately, build it with `VITE_API_URL=https://your-api.example.com/api` and set `CLIENT_URL` on the API.

## API

All routes are under `/api`. Send `Authorization: Bearer <token>` on protected routes.

| Method and path | Access |
|---|---|
| POST `/auth/register`, `/auth/login`, `/auth/forgot-password`, `/auth/reset-password` | Public |
| GET `/auth/me`; PUT `/auth/profile`, `/auth/password` | Signed in |
| GET `/jobs` (`q`, `location`, `type`, `workMode`, `page`, `limit`), `/jobs/:id` | Public |
| GET `/jobs/mine`; POST `/jobs`; PUT `/jobs/:id` | Employer (own jobs) |
| DELETE `/jobs/:id` | Owner or admin |
| GET `/applications/mine`; POST `/applications/jobs/:jobId`; PATCH `/applications/:id/withdraw` | Candidate |
| GET `/applications/jobs/:jobId`; PATCH `/applications/:id/status` | Employer (own jobs) |
| GET `/admin/stats`, `/admin/users`, `/admin/jobs` | Admin |
| PATCH `/admin/users/:id/status`, `/admin/jobs/:id/hidden`; DELETE `/admin/users/:id`, `/admin/jobs/:id` | Admin |
| GET `/notifications`; PATCH `/notifications/:id/read`, `/notifications/read-all` | Signed in |

## Security

bcrypt password hashing, JWT checked against the database on every request, role and ownership checks on the server, field allow-lists, admin sign-up blocked, hashed single-use reset tokens (15 minutes), and rate limiting on login, register and reset.

## Before real users

- **Email is not connected.** In development the reset link is shown on screen and in the server console. In production no link is delivered until you add an email provider in `authController.forgotPassword`.
- Resumes are links (Drive, portfolio site), not file uploads.
- The token is kept in `localStorage`; consider httpOnly cookies for a higher-security deployment.
- Rate limiting is in memory, so it resets on restart and is per server instance.
- Admin lists show the latest 500 records. Applicant lists are not paginated.
- No automated test suite is included.

## What has and has not been tested

Tested: the client builds; API permission, ownership and validation checks with database calls stubbed; pages clicked through in a headless browser with sample API responses.

**Not tested: anything against a real MongoDB** (saving and reading data, the seed script, search queries, unique indexes). After setup, run this once:

1. `npm run seed`, then log in with each demo account.
2. As candidate: search, apply, check that a second application is refused, withdraw.
3. As employer: post, edit and close a job; change an applicant's status.
4. Check the candidate receives the notification.
5. As admin: hide a job, suspend and reinstate a user, delete a test user.
6. Reset a password using the development link.
