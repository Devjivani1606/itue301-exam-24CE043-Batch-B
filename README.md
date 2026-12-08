# MediSlot — Clinic Appointment Booking System

**Course:** ITUE301 — Advanced Web Development Frameworks (B.Tech. Semester 5, AY 2026–27)  
**Exam Set:** Set B (CSPIT / DEPSTAR, CHARUSAT)  
**Tech Stack:** React (Vite) + Express.js + MongoDB (Mongoose) + JWT + bcrypt + node-cache + Node.js EventEmitter

---

## Project Structure

```text
.
├── backend/
│   ├── config/
│   │   ├── cache.js               # node-cache instance (60s TTL) & cache key
│   │   └── db.js                  # MongoDB Mongoose connection
│   ├── events/
│   │   └── appointmentEvents.js   # Custom EventEmitter singleton
│   ├── listeners/
│   │   └── reminderListener.js    # Async 2s SMS reminder listener
│   ├── middleware/
│   │   ├── authGuard.js           # Bearer JWT verification
│   │   ├── authorize.js           # Role-based access control
│   │   ├── errorHandler.js        # Global error mapper (400/409/500, no stack)
│   │   ├── notFound.js            # 404 JSON handler for unknown routes
│   │   ├── requestLogger.js       # Logs [METHOD] [PATH] [STATUS] [TIME ms]
│   │   └── validateAppointment.js # Pre-DB validation for booking payload
│   ├── models/
│   │   ├── Appointment.js         # Appointment schema + compound indexes
│   │   ├── Doctor.js              # Doctor schema
│   │   └── User.js                # User schema (password select: false)
│   ├── routes/
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   └── doctorRoutes.js
│   ├── .env.example
│   ├── package.json
│   ├── seed.js                    # Seeds 4 doctors (1 unavailable) + demo accounts
│   └── server.js                  # Express entry point
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AppointmentCard.jsx
│   │   │   ├── NavBar.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── BookAppointmentPage.jsx
│   │   │   ├── DoctorPanel.jsx    # Lazy-loaded chunk via React.lazy
│   │   │   ├── LoginPage.jsx
│   │   │   └── MyAppointmentsPage.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── .env.example
└── README.md
```

---

## MongoDB Setup Steps

### Option A: Local MongoDB
1. Install MongoDB Community Server and MongoDB Compass (or start the `MongoDB` Windows service).
2. Use `MONGO_URI=mongodb://127.0.0.1:27017/medislot` in `backend/.env`.

### Option B: MongoDB Atlas (Cloud)
1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user and whitelist your current IP address (or `0.0.0.0/0` for exam testing).
3. Copy the Node.js connection string and set it as `MONGO_URI` in `backend/.env`:
   ```env
   MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/medislot?retryWrites=true&w=majority
   ```

---

## How to Run

### 1. Backend Setup & Run
```bash
cd backend
npm install
cp .env.example .env
# Edit backend/.env and set MONGO_URI, JWT_SECRET, and PORT=5000

# Seed at least 3 doctors (includes 1 unavailable doctor) and demo accounts
npm run seed

# Start the backend server (either command works)
npm start
# or
node server.js
```
The API runs at `http://localhost:5000/api/v1`.

**Seeded Demo Accounts (created by `npm run seed`):**
- **Doctor account:** `doctor@medislot.com` / `Doctor@123` (`role: "doctor"`)
- **Patient account:** `patient@medislot.com` / `Patient@123` (`role: "patient"`)

### 2. Frontend Setup & Run
```bash
cd frontend
npm install
cp .env.example .env
# Ensure frontend/.env has: VITE_API_URL=http://localhost:5000/api/v1

# Development server
npm run dev

# Production build (to verify code splitting / lazy chunk)
npm run build
```
The React app runs at `http://localhost:5173`.

---

## API Endpoints (`/api/v1`)

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a patient (`bcrypt` hash; role forced to `patient`) |
| `POST` | `/api/v1/auth/login` | Public | Verify password and issue 1h JWT (`{ id, role }`) |
| `GET` | `/api/v1/doctors` | Public | List doctors with consultation fees (60s `node-cache`, `X-Cache` header) |
| `PATCH` | `/api/v1/doctors/:id` | Doctor | Toggle `isAvailable` and invalidate `doctors:all` cache |
| `POST` | `/api/v1/appointments` | Patient | Book appointment (clash check, server-side fee calculation, emits `appointment-booked`) |
| `GET` | `/api/v1/appointments/my` | Patient | List logged-in patient's appointments sorted newest first with populated doctor |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Owner | Cancel own `booked` appointment (`403` if not owner, `400` if not `booked`) |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor | Advance appointment forward only (`booked → checked-in → in-consultation → completed`) |
| `GET` | `/api/v1/appointments` | Doctor | List appointments for the Doctor Panel workflow |

---

## Task 2: Lazy Loading & Bundle Size Evidence

`DoctorPanel` is loaded via `React.lazy(() => import('./pages/DoctorPanel'))` wrapped in `<Suspense fallback={...}>`, keeping clinician UI code out of the initial patient bundle until `/doctor` is opened.

| Build Configuration | Main JS Bundle (`dist/assets/index-*.js`) | Separate `DoctorPanel` Chunk |
| :--- | :--- | :--- |
| **Before lazy loading** (static import) | `281.04 kB` (gzip: `88.49 kB`) | None (bundled into main JS) |
| **After lazy loading** (`React.lazy` + `Suspense`) | `279.16 kB` (gzip: `88.23 kB`) | `DoctorPanel-*.js` — `3.32 kB` (gzip: `1.37 kB`) |

---

## Task 3: Richardson Maturity Model Level

**Level Reached: Level 2 (HTTP Verbs & Status Codes over Distinct Resources).**  
The MediSlot API models domain entities as distinct noun-based resource URIs (`/api/v1/doctors`, `/api/v1/appointments`) and applies semantically appropriate HTTP methods (`GET`, `POST`, `PATCH`) together with standard status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because JSON responses do not embed HATEOAS hypermedia links describing dynamically discoverable next state transitions.

---

## Task 5(b): In-Memory Cache Response-Time Evidence (`GET /api/v1/doctors`)

> **Action before submission:** Replace the sample timings below with your exact Postman measurements (record 3 `X-Cache: MISS` times after invalidation/expiry and 3 `X-Cache: HIT` times).

| Trial | `X-Cache: MISS` (MongoDB Query) | `X-Cache: HIT` (`node-cache`) |
| :--- | :--- | :--- |
| Run 1 | _e.g. 42 ms_ | _e.g. 3 ms_ |
| Run 2 | _e.g. 38 ms_ | _e.g. 2 ms_ |
| Run 3 | _e.g. 45 ms_ | _e.g. 2 ms_ |
| **Average** | **_e.g. 41.67 ms_** | **_e.g. 2.33 ms_** |

**Interpretation:** Serving `GET /api/v1/doctors` from `node-cache` eliminates the MongoDB network round-trip, query execution, and BSON deserialization overhead, reducing response latency by roughly an order of magnitude during peak morning traffic.

---

## Task 5(d): Horizontal Scaling Analysis (3 Backend Instances Behind a Load Balancer)

Running three Node.js instances behind a load balancer breaks all three in-process mechanisms because each instance holds isolated process memory, violating **stateless service design**. First, `node-cache` becomes inconsistent across nodes—toggling a doctor's availability on Instance 1 only invalidates Instance 1's RAM while Instances 2 and 3 keep serving stale data until TTL expiry; replacing it with a centralized **Redis** cache ensures shared reads and atomic cross-instance invalidation. Second, an in-process `EventEmitter` loses queued reminders if an instance crashes or scales down and cannot distribute background jobs across workers; replacing it with a durable message queue such as **BullMQ (Redis)** or **RabbitMQ** decouples reminder workers from API nodes with retry guarantees. Third, the `findOne` → `create` slot-clash check suffers from a race condition when two patients hit different instances simultaneously; enforcing a **MongoDB partial unique compound index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` for active statuses (`$in: ['booked', 'checked-in', 'in-consultation', 'completed']`) makes uniqueness atomic at the database layer so every API instance stays completely stateless and horizontally scalable.
