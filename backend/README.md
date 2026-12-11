# Kin API

Read-only FastAPI service over the `kin` program: plan status, deadlines,
calendar reminders and activity history. No keys, no database.

Full reference: [`docs/API.md`](../docs/API.md). Interactive docs at `/docs`
once running.

## Run

```bash
cd backend
python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt pytest
cp .env.example .env          # optional
uvicorn app.main:app --reload
```

Open http://127.0.0.1:8000/docs.

## Test

```bash
python -m pytest
```

The tests use a fake RPC plus real account bytes and logs exported from the
program (`tests/fixtures/program.json`, written by `scripts/sync.sh`).

## Layout

| File | Role |
| --- | --- |
| `app/main.py` | Routes, error handling, OpenAPI docs |
| `app/models.py` | Response models: the API contract |
| `app/status.py` | Phase, deadlines, next actions, summary sentence |
| `app/plan.py` | Plan PDA and account decoding |
| `app/idl.py` | Error codes and event decoding from the bundled IDL |
| `app/ics.py` | Calendar reminder (RFC 5545) |
| `app/rpc.py` | Minimal async Solana JSON-RPC client |
| `app/kin_idl.json` | Copy of `idl/kin.json` (a test keeps them equal) |

After changing a route or model, refresh the committed contract:

```bash
python -m scripts.export_openapi
```

## Deploy

`render.yaml` at the repository root deploys this folder to Render. Set
`KIN_WEB_URL` to the web app's URL and `KIN_CORS_ORIGINS` to
`["https://your-app.vercel.app"]`.
