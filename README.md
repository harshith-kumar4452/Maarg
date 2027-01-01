# Maarg

**AI-assisted shipment recovery and intelligent piggyback routing (SH-205)**

Maarg (meaning *path*) is a logistics optimization prototype for misplaced shipments. It predicts misplacement risk, prices recovery urgency, and searches for feasible recovery routes using vehicles already travelling in the right direction.

> Don't just find a route. Find a better recovery outcome.

[Live demo](https://maarg-umber.vercel.app/) · [Sign in / explore role portals](https://maarg-umber.vercel.app/login.html) · [Portfolio case study](https://my-portifolio-six-tau.vercel.app/projects/maarg) · [Database schema & ERD](DATABASE_SCHEMA.html)

---

## What is available today?

| Capability | Status |
| --- | --- |
| Public website and role-based demo interfaces | Live on Vercel |
| Email/password account registration and sign-in | Supabase Auth integration |
| Authenticated account verification | Supabase PostgreSQL RPC |
| Shipment recovery APIs, optimization engines and simulation | Local Python/FastAPI backend |
| Real-time logistics operations in the hosted app | Not deployed; portals use sample data |

**Try it:** open the sign-in page and choose a role. Use the supplied demo credentials to explore the interface, or use the separate Maarg account form to register or sign in with your own email. An actual Supabase account does **not** grant operational permissions or access to live shipment records. Account verification is page-scoped; it is not a persistent role session.

## The problem

When a shipment is misplaced, a dedicated recovery trip can be expensive, slow and wasteful. The best recovery option depends on more than distance: existing vehicle capacity, departure and arrival times, delay penalties, shipment urgency, and the alternatives available as the network changes.

Maarg's current prototype focuses on recovering misplaced shipments. It is also a foundation for a broader reverse-logistics vision, including eventual repair, refurbishment, resale and recycling decisions; those broader product-disposition workflows are not part of the hosted demo.

## How it works

Maarg follows a **Predict → Price → Plan → Prove** decision loop.

| Stage | Approach |
| --- | --- |
| Predict | Estimate misplacement probability, identify risky hub/time combinations, and consider reserving capacity ahead of disruption. |
| Price | Translate shipment urgency into a delay cost (rupees per hour), considering SLA penalties and changes in network conditions. |
| Plan | Compare recovery alternatives, including piggybacking on existing movements, using a time-expanded transportation network. |
| Prove | Explain the selected plan against rejected alternatives and record decisions for review. |

```mermaid
flowchart LR
    A[Shipment and network state] --> B[Predict misplacement risk]
    B --> C[Price urgency]
    C --> D[Generate recovery alternatives]
    D --> E[Select feasible route]
    E --> F[Explain and record outcome]
    F -->|Network changes| A
```

### Recovery intelligence

| Engine | Function |
| --- | --- |
| E1 — Misplacement classifier | Predicts shipment misplacement probability using a trained ML artifact. |
| E2 — Foresight | Evaluates advance cargo-space reservations based on risk. |
| E3 — Hub emergence | Surfaces potential hub locations for operator review. |
| E4 — Adaptive temperature | Scores changing shipment urgency and translates it into a delay penalty. |
| E5 — Bounty market | Evaluates reverse-auction offers from vehicles capable of helping with recovery. |
| E6 — Piggy Router | Searches the time-expanded transport graph for candidate recovery plans. |
| E7 — Graph memory | Retains routing state to support replanning as conditions change. |
| E8 — Counterfactual explainer | Shows the chosen plan, rejected alternatives and cost differences. |
| E9 — Learning | Summarizes observed outcomes and prediction errors for evaluation. |

The adaptive-temperature mechanism represents urgency rather than generative-AI sampling. Piggy routing aims to reuse available cargo space instead of immediately dispatching a dedicated vehicle. Potential benefits are lower recovery costs, fewer unnecessary trips and better use of capacity; these are design objectives, not verified field results.

### Role-based interfaces

| Role | Demo experience |
| --- | --- |
| Admin | Risk heatmaps, policy, metrics, hub candidates and bounty market |
| Dispatcher | Misplaced-shipment queue, recovery plans, alternatives and overrides |
| Driver | Recovery offers, pickup workflow, route and earnings |
| Customer | Shipment timeline, map, urgency and expedite option |

## System architecture

### Hosted demo

```mermaid
flowchart TD
    U[Browser] --> V[Vercel static frontend]
    V --> A[Supabase Auth]
    V --> P[Supabase PostgreSQL: account status RPC]
    V --> S[Sample-data role portals]
```

The browser uses the Supabase publishable key. After authentication, the account form verifies the user with Supabase Auth and calls the authenticated-only `maarg_account_status()` function. The function returns the current authenticated user's ID, which the client checks against their verified identity.

### Local recovery backend

```mermaid
flowchart TD
    UI[Frontend] --> API[FastAPI REST and WebSocket API]
    API --> Auth[Firebase ID token and role checks]
    API --> E[Recovery orchestration and simulation]
    E --> ML[Misplacement model]
    E --> G[Temperature, auction, graph routing and explanation]
    API --> DB[SQLAlchemy: SQLite or PostgreSQL]
```

The two modes are currently separate. The hosted frontend is not connected to the FastAPI recovery engine, and Supabase Auth has not replaced the backend's Firebase authorization. The in-memory simulation and WebSocket workflow require a separately hosted persistent service or architectural migration.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | HTML, CSS, vanilla JavaScript |
| Maps | Leaflet; optional Google Maps integration |
| Backend | Python 3.14, FastAPI, Uvicorn, WebSockets |
| Machine learning | scikit-learn, pandas, joblib |
| Optimization | Risk scoring, adaptive urgency, reverse auctions, time-expanded graph search |
| Database | SQLite for local development; PostgreSQL/Supabase; SQLAlchemy and Alembic |
| Authentication | Supabase Auth for hosted accounts; Firebase Admin for local API identity and roles |
| Hosting | Vercel static frontend; recovery API hosting pending |

## Run locally

### Prerequisites

- Python 3.14 (the backend dependencies target this version).
- Node.js 18 or newer.
- Git.

```bash
git clone https://github.com/harshith-kumar4452/Maarg.git
cd Maarg
```

### 1. Start the backend

Windows PowerShell:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

On macOS/Linux, activate with `source .venv/bin/activate` and copy the example with `cp .env.example .env`.

Edit the local `backend/.env`. The provided example defaults to SQLite and Firebase authentication. Supply your own Firebase credentials for authenticated testing. For an isolated local-only development session, the backend also supports `AUTH_MODE=disabled`; never use disabled authentication for a production or publicly accessible service.

```bash
python -m uvicorn app.main:app --reload
```

- API: `http://localhost:8000`
- Swagger UI: `http://localhost:8000/docs`
- Health / readiness: `http://localhost:8000/health` and `http://localhost:8000/ready`

### 2. Start the frontend

From a separate terminal at the repository root:

```bash
cd frontend
npm run dev
```

Open `http://localhost:5173`. The script generates `sidecar-site/js/config.js` and serves the static site using Python's HTTP server. The default API origin is `http://localhost:8000`; no bundler is required.

The frontend config generator reads **process environment variables**, not an automatically loaded `frontend/.env`. For example, to override the API origin in PowerShell:

```powershell
$env:MAARG_API_BASE_URL = "http://localhost:8000"
npm run dev
```

Leave `MAARG_SUPABASE_ONLY` unset for the local backend mode.

### Configuration

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Backend SQLite or PostgreSQL connection |
| `ENVIRONMENT`, `AUTH_MODE` | Backend runtime and authentication mode |
| `FIREBASE_CREDENTIALS_JSON` or `FIREBASE_CREDENTIALS_PATH` | Backend Firebase Admin credentials |
| `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_APP_ID` | Firebase web configuration |
| `CORS_ORIGINS` | Allowed frontend origins |
| `MAARG_API_BASE_URL` | Frontend API origin in local backend mode |
| `MAARG_GOOGLE_MAPS_API_KEY` | Optional restricted browser Maps key; Leaflet is the fallback |
| `MAARG_SUPABASE_ONLY` | Set to `true` for hosted account/demo mode |
| `MAARG_SUPABASE_URL` | Supabase project HTTPS URL |
| `MAARG_SUPABASE_PUBLISHABLE_KEY` | Supabase browser-safe publishable key |

See [backend/.env.example](backend/.env.example) for backend defaults. Never expose service-role credentials, PostgreSQL passwords, Firebase service-account JSON or other secrets in frontend environment variables, generated JavaScript or source control.

## API and simulation

The local API exposes Swagger documentation, public health/readiness probes, and protected logistics operations. The routes are also registered under `/api/v1`.

| Local endpoint | Purpose |
| --- | --- |
| `GET /health`, `GET /ready` | Service and dependency checks |
| `GET /model/status` | Active model status |
| `POST /model/predict` | Predict misplacement risk |
| `GET /shipments` | List shipments |
| `GET /shipments/{shipment_id}/recovery-plan` | Committed recovery plan and alternatives |
| `GET /simulate/state` | Simulation state |
| `POST /simulate/reset` | Rebuild the demo world |
| `POST /simulate/tick` | Advance the simulated clock |
| `POST /simulate/recover/{shipment_id}` | Run the recovery pipeline |

Protected endpoints require the appropriate backend identity and role. There is no public recovery API endpoint at the current Vercel deployment. Use an isolated local database for simulation and mutating requests.

## Deployment

The frontend is deployed from `frontend/` using [frontend/vercel.json](frontend/vercel.json):

- Build command: `npm run build`
- Output directory: `sidecar-site`
- Hosted mode: set `MAARG_SUPABASE_ONLY=true`, `MAARG_SUPABASE_URL`, and `MAARG_SUPABASE_PUBLISHABLE_KEY` in Vercel.
- On a new Supabase project, apply [supabase/maarg_account_status.sql](supabase/maarg_account_status.sql) once to create the authenticated-only account verification function. Configure email authentication and the appropriate site URL in Supabase.

The existing [render.yaml](render.yaml) is a deployment blueprint, not an active backend deployment. Real logistics operations need a backend host, secure end-to-end identity and authorization, and verified data access.

## Project structure

```text
Maarg/
├── backend/
│   ├── app/
│   │   ├── api/           # FastAPI routes
│   │   ├── engines/       # Recovery and prediction engines
│   │   ├── core/          # Configuration, database and security
│   │   ├── services/      # Recovery orchestration
│   │   ├── workers/       # Simulation
│   │   └── main.py
│   ├── .env.example
│   ├── requirements.txt
│   └── runtime.txt
├── frontend/
│   ├── sidecar-site/      # Static site, maps and role portals
│   ├── scripts/           # Build-time configuration
│   ├── package.json
│   └── vercel.json
├── supabase/
│   └── maarg_account_status.sql
├── DATABASE_SCHEMA.html
├── render.yaml
└── README.md
```

## Roadmap

- [x] Public Vercel frontend and role-based sample interfaces.
- [x] Supabase account registration, sign-in and restricted database verification integration.
- [x] Local recovery API, model inference and simulation implemented.
- [ ] Verify the complete account flow with a real authorized account.
- [ ] Deploy the persistent recovery API and migrate its authorization to a consistent hosted identity model.
- [ ] Connect role portals to real, access-controlled logistics data.
- [ ] Evaluate route fusion and broader network consolidation, recovery outcomes and sustainability.
- [ ] Expand beyond shipment recovery into product disposition (repair, refurbishment, resale and recycling).

---

**Maarg is a working prototype, not a production logistics service.** Its goal is to make shipment recovery more adaptive, transparent and resource-efficient.

[Explore Maarg](https://maarg-umber.vercel.app/) · [View the project case study](https://my-portifolio-six-tau.vercel.app/projects/maarg)
