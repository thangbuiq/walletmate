# walletmate-pwa-app

Next.js 15 PWA frontend: mobile-first, installable and offline-first.

## Environment Variables

Copy `.env.example` to `.env`:

```bash
DATABASE_URL=postgresql://user:password@host/db
AUTH_SECRET=your-secret-key        # openssl rand -base64 32
GITHUB_ID=your-oauth-app-id        # optional, for GitHub login
GITHUB_SECRET=your-oauth-app-secret
NEXT_PUBLIC_API_URL=http://localhost:8000
API_URL=http://localhost:8000      # used by server routes
```

## Commands

```bash
bun install          # Install dependencies
bun run db:push      # Create or update database tables
bun dev              # Dev server (port 3000)
bun test             # Unit tests
bun run lint         # ESLint
bun run build        # Production build
```

The service worker is disabled in `bun dev`. To try install and offline behaviour, run `bun run build && bun run start`.

## Structure

```
app/                  # Routes, API handlers, global styles
components/
  charts/             # Category, monthly trend and spending pace
  dashboard/          # Greeting, today snapshot, saving tips
  forms/              # Manual entry and file import
  shared/             # Smart input, navigation, settings, banners
  ui/                 # Base controls
db/                   # Drizzle schema
hooks/                # Custom hooks
lib/                  # Utilities, i18n, auth, offline queue
tests/                # Bun tests
types/                # TypeScript types
```

## Design

- `app/design.css` - fonts, shapes and motifs shared by every theme
- `lib/palette.ts` - color themes; add one with a dark and a light variant
- [`../DESIGN.md`](../DESIGN.md) - the design system

## Key Files

- `components/shared/SmartInput.tsx` - AI text/image input
- `components/shared/InstallBanner.tsx` - install prompt (`lib/pwa.ts`)
- `lib/offline/queue.ts` - pending changes made offline
- `lib/fx.ts` - historical USD/VND rates
- `lib/api.ts` - Python backend API client
- `lib/i18n/translations.ts` - Vietnamese/English strings
- `app/(dashboard)/dashboard/page.tsx` - Main dashboard
