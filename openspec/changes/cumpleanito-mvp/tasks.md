# Cumpleanito MVP - Task Breakdown

> **Change**: cumpleanito-mvp
> **Total Tasks**: 88
> **Estimated Sessions**: ~25-30

---

## Phase 1: Infrastructure & Setup (Foundation)

| # | Task | Depends On | Est. Sessions | Notes |
|---|------|------------|---------------|-------|
| 1.1 | Initialize git repo + GitHub remote | — | 0.5 | `git init`, `gh repo create`, push initial commit |
| 1.2 | Create Netlify site + link to GitHub | 1.1 | 0.5 | Netlify UI or CLI; configure build command: `npm run build`, publish: `dist` |
| 1.3 | Create Supabase project + link CLI | — | 0.5 | `supabase init`, `supabase link --project-ref <ref>` |
| 1.4 | Configure environment variables | 1.2, 1.3 | 1 | Local `.env`, Netlify preview/prod env vars, Supabase Secrets (VAPID, service role) |
| 1.5 | Set up GitHub Actions CI/CD | 1.1, 1.2, 1.3 | 1.5 | Lint, type-check, build, Netlify deploy, Supabase db push + functions deploy |
| 1.6 | Initialize Vite + React + TS + Tailwind + deps | 1.1 | 1 | `npm create vite@latest`, install all deps listed in design.md |
| 1.7 | Configure vite-plugin-pwa (injectManifest) + custom sw.ts | 1.6 | 1 | `vite-plugin-pwa`, custom `public/sw.ts`, manifest config |
| 1.8 | Set up ESLint + Prettier + TypeScript strict mode | 1.6 | 0.5 | Airbnb/Recommended, strict TS config, pre-commit hooks via Husky |
| 1.9 | Generate VAPID keys + configure in Netlify + Supabase Secrets | 1.3 | 0.5 | `web-push generate-vapid-keys`, store public/private keys |

**Phase 1 Total**: ~6.5 sessions

---

## Phase 2: Database & Backend (Supabase)

| # | Task | Depends On | Est. Sessions | Notes |
|---|------|------------|---------------|-------|
| 2.1 | Migration: `profiles` table + RLS + trigger on auth.users | 1.3 | 1 | `supabase migration new create_profiles` |
| 2.2 | Migration: `people` table + RLS + indexes | 2.1 | 1 | Composite index on `(user_id, birthday_month, birthday_day)` |
| 2.3 | Migration: `groups` + `people_groups` + RLS | 2.1 | 1 | Many-to-many join table |
| 2.4 | Migration: `push_subscriptions` + RLS | 2.1 | 0.5 | Unique constraint on `(user_id, endpoint_hash)` |
| 2.5 | Migration: `notification_preferences` + RLS | 2.1 | 0.5 | MVP: just `global_enabled` boolean |
| 2.6 | Migration: `meta` table (daily_birthday_check) | 2.1 | 0.5 | Single row key-value store |
| 2.7 | Migration: pg_cron job `daily_birthday_check` (0 9 * * *) | 2.6 | 0.5 | `CREATE EXTENSION pg_cron; SELECT cron.schedule(...)` |
| 2.8 | Generate TypeScript types from Supabase | 2.1-2.7 | 0.5 | `supabase gen types typescript --local > src/shared/types/database.ts` |
| 2.9 | Edge Function: `send_daily_birthday_notifications` | 2.7, 2.8 | 1.5 | Deno, web-push, VAPID, query birthdays for today, send notifications |
| 2.10 | Edge Function: `subscribe_push` (upsert subscription) | 2.4, 2.8 | 1 | Upsert on `(user_id, endpoint_hash)`, store p256dh, auth, user_agent |
| 2.11 | Edge Function: `unsubscribe_push` (mark inactive) | 2.4, 2.8 | 0.5 | Soft delete: `active = false` |
| 2.12 | Deploy Edge Functions + test with manual invocation | 2.9-2.11 | 1 | `supabase functions deploy`, test via curl/Postman |
| 2.13 | Verify pg_cron runs (or document GitHub Actions fallback) | 2.7, 2.12 | 0.5 | Check `cron.job_run_details` or add GH Actions daily workflow |

**Phase 2 Total**: ~10 sessions

---

## Phase 3: Auth & Onboarding (Frontend)

| # | Task | Depends On | Est. Sessions | Notes |
|---|------|------------|---------------|-------|
| 3.1 | Create Supabase client (`shared/lib/supabase.ts`) | 1.6, 2.8 | 0.5 | `createClient` with env vars, export types |
| 3.2 | Create auth store (Zustand): user, session, profile, login/logout/oauth | 3.1 | 1 | Persist session, `onAuthStateChange` listener |
| 3.3 | Build `/auth/login` page: Email/Password + Google button | 3.2, 4.1 | 1 | React Hook Form + Zod, Supabase `signInWithPassword`, `signInWithOAuth` |
| 3.4 | Build `/auth/register` page: Email/Password form | 3.3 | 0.5 | `signUp`, email redirect to `/auth/callback` |
| 3.5 | Build `/auth/callback` page: exchange code + redirect | 3.4 | 0.5 | `exchangeCodeForSession`, redirect to `/onboarding` or `/` |
| 3.6 | Build protected route wrapper + layout | 3.2 | 0.5 | `<RequireAuth>` component, redirect to `/auth/login` |
| 3.7 | Build onboarding store: track step, completion | 3.2 | 0.5 | Zustand, persist `completed` flag in localStorage |
| 3.8 | Build `/onboarding` page (3 steps) | 3.7, 4.1, 7.2 | 1.5 | Step 1: PWA install; Step 2: Notification perm + subscribe; Step 3: Complete |
| 3.9 | Integrate onboarding check in App layout | 3.6, 3.8 | 0.5 | Redirect to `/onboarding` if not completed |
| 3.10 | Test full auth + onboarding flow | 3.3-3.9 | 1 | E2E manual test: signup → email verify → onboarding → dashboard |

**Phase 3 Total**: ~7 sessions

---

## Phase 4: Dashboard & Core UI

| # | Task | Depends On | Est. Sessions | Notes |
|---|------|------------|---------------|-------|
| 4.1 | Create shared UI components (Button, Input, Select, Dialog, Sheet, Toast, Avatar, Badge, Card) | 1.6 | 2 | Radix UI primitives + Tailwind, consistent API |
| 4.2 | Create date utils (`shared/lib/dates.ts`) | 1.6 | 0.5 | `formatBirthday`, `daysUntil`, `getAge`, `getUpcomingBirthdays` using `date-fns-tz` |
| 4.3 | Build Dashboard page (`/`) | 4.1, 4.2, 4.4 | 1.5 | Sections: Hoy, Próximos 7 días, Esta semana count, Empty state CTA |
| 4.4 | Create people store (Zustand + persist): people[], filters, CRUD actions | 3.1 | 1 | Fetch from Supabase, optimistic updates, sync with React Query |
| 4.5 | Build `/people` list page: search, filter by group, sort, empty state | 4.1, 4.4 | 1 | React Query for server state, Zustand for UI filters |
| 4.6 | Build `/people/new` page: form with Zod validation, photo upload | 4.1, 4.4, 4.5 | 1.5 | React Hook Form + Zod, Supabase Storage upload, optimistic create |
| 4.7 | Build `/people/:id` detail page: tabs (Info/Notas/Acciones), deep links | 4.1, 4.4 | 1.5 | Tabs via Radix, WhatsApp `wa.me`, Instagram `instagram://user` |
| 4.8 | Build `/people/:id/edit` page: pre-filled form, delete photo | 4.6 | 1 | Prefill form, handle photo removal |
| 4.9 | Build groups store + CRUD | 4.4 | 0.5 | Similar pattern to people store |
| 4.10 | Build `/groups` list + `/groups/new` + `/groups/:id` detail | 4.1, 4.9 | 1 | List with member count, create/edit modals |
| 4.11 | Integrate groups into people form (multi-select) | 4.6, 4.10 | 0.5 | Multi-select component, sync `people_groups` join table |

**Phase 4 Total**: ~11 sessions

---

## Phase 5: Calendar

| # | Task | Depends On | Est. Sessions | Notes |
|---|------|------------|---------------|-------|
| 5.1 | Build `/calendar` page: month grid, header with navigation | 4.1, 4.2 | 1 | CSS Grid for calendar, month/year header with prev/next |
| 5.2 | Implement day cell rendering (today highlight, birthday dots, count badge) | 5.1, 4.2 | 1 | Color-coded dots per group, badge with count |
| 5.3 | Implement filter dropdown (Todos / Grupo / Buscar) | 5.1, 4.9 | 0.5 | Filter birthdays by group or search term |
| 5.4 | Build BirthdayBottomSheet (mobile) / Modal (desktop) for day click | 4.1, 5.2 | 1 | Radix Dialog/Sheet, responsive breakpoint |
| 5.5 | Add keyboard navigation (arrows, Enter, Escape) | 5.1 | 0.5 | `onKeyDown` on grid, focus management |
| 5.6 | Optimize: fetch birthdays for month via single query | 4.4, 5.1 | 0.5 | Supabase query with `OR` on month/day, or RPC function |

**Phase 5 Total**: ~4.5 sessions

---

## Phase 6: Settings & Notifications

| # | Task | Depends On | Est. Sessions | Notes |
|---|------|------------|---------------|-------|
| 6.1 | Build `/settings` page with tabs | 4.1 | 0.5 | Radix Tabs, sections: Profile, Notifications, About |
| 6.2 | Build `/settings/profile`: name, avatar, birth_date, timezone | 3.1, 4.1, 6.1 | 1 | Avatar upload to Storage, timezone searchable select (IANA tz database) |
| 6.3 | Build `/settings/notifications`: global ON/OFF toggle | 2.10, 2.11, 6.1, 7.2 | 1 | ON → call `subscribe_push`, OFF → call `unsubscribe_push`, show status |
| 6.4 | Persist notification preference in `notification_preferences` table | 6.3 | 0.5 | Sync with Supabase on toggle, read on load |

**Phase 6 Total**: ~3 sessions

---

## Phase 7: Web Push & PWA Polish

| # | Task | Depends On | Est. Sessions | Notes |
|---|------|------------|---------------|-------|
| 7.1 | Implement custom `sw.ts`: precache, navigation fallback, push event, notificationclick, skipWaiting + claim | 1.7 | 1.5 | Workbox `injectManifest`, handle `push` → `showNotification`, `notificationclick` → focus/navigate |
| 7.2 | Implement `usePushSubscription` hook: requestPermission, subscribe, hash(endpoint), save via Edge Function, VAPID rotation | 2.10, 3.1 | 1.5 | `crypto.subtle.digest` for endpoint hash, re-subscribe if VAPID key changed |
| 7.3 | Implement `useNotificationPermission` hook | 7.2 | 0.5 | Track `Notification.permission`, request if default |
| 7.4 | Test on Android (Chrome) + iOS (Safari 16.4+ installed PWA) | 7.1, 7.2, 3.8 | 1 | Physical device testing required for push |
| 7.5 | Add PWA install prompt handling (beforeinstallprompt event) | 7.1, 3.8 | 0.5 | Custom install button, dismiss/accept handlers |

**Phase 7 Total**: ~5 sessions

---

## Phase 8: Polish, Testing & Launch

| # | Task | Depends On | Est. Sessions | Notes |
|---|------|------------|---------------|-------|
| 8.1 | Add loading states, error boundaries, toasts | 4.1, 4.3 | 1 | React Query loading/error, ErrorBoundary wrapper, toast system |
| 8.2 | Implement offline support (Zustand persist + SW cache) | 4.4, 7.1 | 1 | Zustand persist middleware, SW cache-first for static assets |
| 8.3 | Accessibility audit: ARIA labels, keyboard nav, color contrast | 4.1, 5.5 | 1 | axe-core, manual keyboard testing, WCAG AA |
| 8.4 | Performance: bundle analysis, lazy load routes, optimize images | 1.6, 1.7 | 1 | `vite-bundle-analyzer`, `React.lazy` for routes, WebP images |
| 8.5 | Test full flows: signup → onboarding → add people → get notification | 3.10, 4.7, 7.4 | 1.5 | End-to-end manual test checklist |
| 8.6 | Configure Netlify production deploy + custom domain (if any) | 1.2, 8.5 | 0.5 | Netlify prod branch, custom domain DNS |
| 8.7 | Verify Supabase production project + pg_cron active | 2.13 | 0.5 | Check production Supabase, verify cron job runs |
| 8.8 | Documentation: README, deployment guide, env vars checklist | 8.6 | 0.5 | Markdown docs in repo |

**Phase 8 Total**: ~7 sessions

---

## Summary

| Phase | Tasks | Est. Sessions |
|-------|-------|---------------|
| 1: Infrastructure & Setup | 9 | 6.5 |
| 2: Database & Backend | 13 | 10 |
| 3: Auth & Onboarding | 10 | 7 |
| 4: Dashboard & Core UI | 11 | 11 |
| 5: Calendar | 6 | 4.5 |
| 6: Settings & Notifications | 4 | 3 |
| 7: Web Push & PWA Polish | 5 | 5 |
| 8: Polish, Testing & Launch | 8 | 7 |
| **Total** | **66** | **~54** |

> **Note**: Sessions are estimated for a single developer. Parallelizable tasks (e.g., UI components, migrations) can reduce calendar time. Add ~20% buffer for integration/debugging.

---

## Dependency Graph (Critical Path)

```
1.1 → 1.2 → 1.4 → 1.5
  ↓         ↓
1.3 → 1.4 → 1.9
  ↓
1.6 → 1.7 → 1.8
  ↓
2.1 → 2.2 → 2.3 → 2.4 → 2.5 → 2.6 → 2.7 → 2.8
                    ↓              ↓
                  2.9 ← 2.10 ← 2.11 → 2.12 → 2.13
                                                      ↓
3.1 → 3.2 → 3.3 → 3.4 → 3.5 → 3.6 → 3.7 → 3.8 → 3.9 → 3.10
  ↓                    ↓
4.1 → 4.2 → 4.4 → 4.5 → 4.6 → 4.7 → 4.8
  ↓              ↓
4.9 → 4.10 → 4.11
  ↓
5.1 → 5.2 → 5.3 → 5.4 → 5.5 → 5.6
  ↓
6.1 → 6.2
  ↓
6.3 → 6.4
  ↓
7.1 → 7.2 → 7.3 → 7.4 → 7.5
  ↓
8.1 → 8.2 → 8.3 → 8.4 → 8.5 → 8.6 → 8.7 → 8.8
```

---

## Task Assignment Suggestions (if working in parallel)

| Track | Tasks |
|-------|-------|
| **Backend/Infra** | 1.1-1.5, 1.9, 2.1-2.13 |
| **Frontend Core** | 1.6-1.8, 3.1-3.2, 4.1-4.2, 4.4 |
| **Auth/Onboarding** | 3.3-3.10 |
| **Dashboard/People** | 4.3, 4.5-4.8 |
| **Groups/Calendar** | 4.9-4.11, 5.1-5.6 |
| **Settings/Push** | 6.1-6.4, 7.1-7.5 |
| **Polish/Launch** | 8.1-8.8 |

---

## Definition of Done per Task

- [ ] Code implemented
- [ ] TypeScript compiles (`npm run type-check`)
- [ ] Lint passes (`npm run lint`)
- [ ] Unit/component tests pass (if applicable)
- [ ] Manual verification in browser
- [ ] No console errors/warnings
- [ ] Responsive on mobile (375px) and desktop (1440px)

---

*Generated for cumpleanito-mvp change. Update as tasks are completed.*