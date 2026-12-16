# AGENTS.md

## Repo layout

Monorepo with two apps:

- `walletmate-api/` - Python 3.12 FastAPI backend (AI expense/income parsing)
- `walletmate-pwa-app/` - Next.js 15 PWA frontend (TypeScript, Bun)

Root `pyproject.toml` defines a `uv` workspace with `walletmate-api` as the only member.

## Commands

### Setup

```bash
just setup        # uv sync (api) + bun install (pwa)
pre-commit install
```

### Dev servers

```bash
just all          # runs both API (:8000) and UI (:3000) concurrently
just api          # API only
just ui           # UI only
```

### Backend (`walletmate-api/`)

```bash
uv run uvicorn src.main:app --reload   # dev server
uv run ruff check .                    # lint
uv run ruff format .                   # format
uv run mypy src/                       # type check
```

### Frontend (`walletmate-pwa-app/`)

```bash
bun dev           # dev server (port 3000)
bun run build     # production build
bun run lint      # eslint
```

### Pre-commit

```bash
pre-commit run --all-files
```

Runs: trailing-whitespace, end-of-file-fixer, check-yaml, check-merge-conflict, debug-statements, ruff check+format (api), mypy (api src), eslint+prettier (pwa).

## Backend conventions

- Entry points: `src/main.py` (dev), `api/index.py` (Vercel serverless - imports `src.main:app`)
- Docs at `/swagger` (not `/docs`)
- Validation errors return HTTP 400 (not 422) - custom exception handler in `src/main.py`
- CORS allows `localhost:3000` and `walletmate.vercel.app`
- Uses LangChain + OpenAI (`gpt-4o-mini`) for AI parsing, with `temperature=0` and a strict JSON schema (`OPENAI_STRICT_SCHEMA`)
- Imports are absolute (`from src.config import ...`); ruff bans relative imports (TID252)
- Categories are in Vietnamese (see `src/config.py`); expense and income have separate lists, "Khác" is in both
- AI parsing lives in `src/smart_parser/`; routes only call `SmartTransactionParser` (injected with `Depends(get_smart_parser)`, overridden in tests):
  - `parser.py` - `SmartTransactionParser` facade: `parse_text`, `parse_image`, `parse_file`
  - `llm.py` - `ModelClient` (strict JSON schema, switches to function calling if the provider rejects it) and `LLMExtractor` (backup model `OPENAI_FALLBACK_MODEL` on transient errors). Every attempt shares one deadline: `TEXT_BUDGET` 12 s (then rules), `IMAGE_BUDGET` 20 s, `BATCH_BUDGET` 55 s per chunk
  - `rules.py` - `RuleBasedParser`, used ONLY as a fallback for text when the model fails or is not configured (`source: "rules"`); never instead of the AI
  - `validation.py` (`TransactionValidator`), `messages.py` (`MessageBuilder`), `prompts.py` (static system prompts), `dates.py` (`DateResolver`), `files.py` (`FileRowReader`, lazy openpyxl/pypdf), `cache.py` (`ParseCache`), `errors.py`
- Errors raised by the parser are mapped to HTTP in `src/responses.py`
- All parse endpoints return `{"transactions": [...], "truncated": bool, "source": "ai" | "rules"}`; `/api/parse-text` can return several transactions, `/api/parse-image` returns one
- Errors are `{"error", "code"}`; input that is not a transaction returns 422 with code `not_transaction_text`, `not_transaction_image` or `no_transactions` (batch). The PWA shows its own translated message per code
- Clients send `today` (their local YYYY-MM-DD); otherwise the server uses `APP_TIMEZONE`
- Batch files are split into chunks parsed in parallel; amounts not found in the file come back with `needsReview: true`
- The PWA does not retry HTTP 500 (`lib/retry.ts`): the API has already used its fallbacks
- On launch the PWA shows a splash (`components/shared/ApiWakeGate.tsx`) and pings `/api/health` to wake the serverless API; it opens after the API answers, after 8 s at most, or at once when offline
- Smart input shows `ParseProgress` (hairline bar + stage text) while the AI works
- Smart input notes are capped at 500 characters in the UI (`MAX_NOTE_LENGTH` in `lib/api.ts`, equal to the API's `MAX_TEXT_LENGTH`); a counter appears near the limit
- Several drafts are reviewed in `components/shared/DraftReview.tsx`: compact rows that expand to the full form, per-currency spent/received totals, and one save toast via `useCreateTransaction().mutateMany`
- Draft dates show a relative label (`lib/relative-day.ts`: hôm qua, thứ 3 tuần này/tuần trước; older dates as dd/MM), weeks start on Monday
- mypy config lives in `walletmate-api/pyproject.toml`

## Frontend conventions

- Package manager: **Bun** (not npm/yarn/pnpm)
- Path alias: `@/*` → `./*` (see `tsconfig.json`)
- DB: Drizzle ORM + Neon PostgreSQL serverless (`@neondatabase/serverless`)
- Auth: NextAuth v5 (beta) - GitHub OAuth + demo credentials provider
- PWA: Serwist (`@serwist/next`) - `public/sw.js` is generated (gitignored)
- i18n: Vietnamese & English (`lib/i18n/translations.ts`)
- Offline-first: `lib/offline/queue.ts` for pending mutations
- Tailwind CSS v4 with `@tailwindcss/postcss`
- Strict TypeScript, `noEmit`
- Dashboard analytics helpers live in `lib/analytics.ts`; chart components should stay presentational and use Recharts.
- Transactions page defaults to card view on phones and table view on wider screens, until the user picks one. Edit and delete are intentionally available from card view, with a table-view tip directing users to switch views.

## Deployment

Both apps deploy to Vercel on merge to `main`:

- API: `walletmate-api/vercel.json` → `api/index.py`
- PWA: `walletmate-pwa-app/vercel.json` → Next.js build

## Environment

`.env` files are gitignored. Copy from `.env.example`:

- `walletmate-api/.env` - `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `OPENAI_MODEL`, optional `OPENAI_FALLBACK_MODEL`, `API_URL`
- `walletmate-pwa-app/.env` - `DATABASE_URL`, `AUTH_SECRET`, `GITHUB_ID`, `GITHUB_SECRET`, `NEXT_PUBLIC_API_URL`

## Testing

- Backend: `cd walletmate-api && uv run pytest` (tests use a fake model; no API key needed)
- Real-world cases live in `walletmate-api/tests/cases.py`; the rules must be right on every case they are confident about
- Live accuracy check against the real model (costs API calls): `WALLETMATE_LIVE_EVAL=1 uv run pytest tests/test_live_eval.py -s`
- Frontend: `cd walletmate-pwa-app && bun test`
