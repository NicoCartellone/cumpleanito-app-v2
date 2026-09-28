# Proposal: cumpleanito-mvp

## Intent

Build a birthday tracking PWA ("cumpleanito") that helps Spanish-speaking users (Rioplatense) never miss a birthday again. Core value: zero-friction setup → install PWA → get daily push notifications at 9 AM in user's timezone with today's + upcoming birthdays → one-tap WhatsApp messaging.

## Scope

### In Scope
- **Auth**: Email/password + Google OAuth (Supabase Auth), protected routes, `/auth/callback` technical endpoint
- **Onboarding (one-time)**: Detect PWA install status (`display-mode: standalone`), guide "Add to Home Screen" (critical iOS), request notification permission, subscribe to Web Push, persist `onboarding_completed=true`
- **Dashboard (`/`)**: Hoy (today's birthdays + WhatsApp actions), Próximos 7 días (list with days remaining), Esta semana (summary count), empty state CTA
- **Personas CRUD (`/people*`)**: List (search, group filter), Create/Detail/Edit (name, day/month, optional year, relationship type, groups, WhatsApp, Instagram, notes, photo → Supabase Storage)
- **Grupos CRUD (`/groups*`)**: List/Create/Detail, many-to-many persona↔grupo, emoji + color per group
- **Calendario (`/calendar`)**: Monthly grid 7×6, prev/next/today nav, filters (all/group/search), visual indicators (🔵1, 🔴2+, ⚪today), day click → bottom sheet
- **Settings (`/settings*`)**: Profile (name, avatar, DOB, IANA timezone), Notifications (MVP: global ON/OFF only, fixed 7/1/0 days config), Account
- **Web Push Backend**: Daily pg_cron 9 AM UTC → Edge Function `send_daily_birthday_notifications()` → per-user timezone "today" calc → group today + upcoming 7 days → single Web Push via `web-push` + VAPID → cleanup 404/410 subs

### Out of Scope
- Recurring/custom notification schedules (V2)
- Per-relationship-type notification config (V2)
- Birthday reminders via email/SMS
- Import from contacts/CSV
- Shared calendars / family accounts
- Admin panel / analytics
- iOS/Android native apps

## Approach

**Architecture**: Clean Architecture (Supabase backend: RLS policies, Edge Functions, pg_cron) + Screaming Architecture (frontend by feature: `/features/auth`, `/features/people`, `/features/groups`, `/features/calendar`, `/features/settings`, `/features/notifications`).

**Frontend State**: Zustand (global: auth, people, groups, ui) + React Query (server state, caching, mutations).

**Forms**: React Hook Form + Zod schemas (shared types).

**Dates**: `date-fns` + `date-fns-tz` for IANA timezone math (critical for "today" calculation).

**PWA**: `vite-plugin-pwa` (injectManifest) → custom Service Worker for Web Push subscription lifecycle.

**Backend**: Supabase (PostgreSQL + Auth + Edge Functions + pg_cron + Storage + RLS). All tables secured by `user_id`.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `supabase/migrations/` | New | 6 tables: profiles, people, groups, people_groups, push_subscriptions, notification_preferences + RLS policies |
| `supabase/functions/send_daily_birthday_notifications/` | New | Edge Function: daily notification logic, Web Push send, subscription cleanup |
| `supabase/cron/` | New | pg_cron job: daily 9 AM UTC trigger |
| `src/features/auth/` | New | Login, register, OAuth callback, protected routes, session management |
| `src/features/onboarding/` | New | PWA install detection, notification permission, Web Push subscription, completion flag |
| `src/features/people/` | New | CRUD pages, forms, list, detail, photo upload to Storage |
| `src/features/groups/` | New | CRUD pages, many-to-many management |
| `src/features/calendar/` | New | Monthly grid, filters, day detail bottom sheet |
| `src/features/settings/` | New | Profile, notifications (global toggle), account tabs |
| `src/features/notifications/` | New | Web Push client subscription, VAPID public key, SW registration |
| `src/store/` | New | Zustand stores (auth, people, groups, ui) |
| `src/hooks/` | New | Custom hooks: useAuth, usePeople, useGroups, useCalendar, usePush |
| `public/sw.js` | New | Custom Service Worker for push events, notification click handling |
| `vite.config.ts` | Modified | PWA plugin config, VAPID env vars |
| `.env.example` | New | Supabase keys, VAPID keys, Supabase URL |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| iOS Safari PWA push limitations (no background push unless installed) | High | Onboarding forces "Add to Home Screen" education; detect `display-mode: standalone` |
| Web Push subscription churn (expired endpoints, user revokes) | Medium | Daily cleanup job marks 404/410 as inactive; re-subscribe on app focus |
| Timezone edge cases (DST transitions, IANA updates) | Medium | Use `date-fns-tz` with `timezone` from profile; test boundary dates |
| Supabase Free tier limits (500MB DB, 2GB bandwidth, 1GB Storage) | Low | Monitor usage; optimize queries; compress images client-side before upload |
| VAPID key rotation complexity | Low | Generate once, store in Supabase Vault; document rotation procedure |
| pg_cron not available on Supabase Free (requires Pro) | High | **Mitigation**: Use Edge Function + cron-job.org / GitHub Actions as fallback; document clearly |
| Netlify Free build minutes / bandwidth | Low | Optimize bundle; enable caching; monitor usage |

## Rollback Plan

1. **Frontend**: Revert `main` branch to pre-MVP commit; Netlify auto-deploys previous build
2. **Database**: Run down migrations in reverse order (drop tables, functions, cron job)
3. **Edge Functions**: `supabase functions delete send_daily_birthday_notifications`
4. **VAPID Keys**: Revoke in Supabase Vault; generate new pair for next attempt
5. **Service Worker**: Unregister via `navigator.serviceWorker.getRegistrations().forEach(r => r.unregister())` on next visit

## Dependencies

- Supabase project provisioned (PostgreSQL + Auth + Edge Functions + pg_cron + Storage)
- VAPID key pair generated (`npx web-push generate-vapid-keys`)
- Netlify site connected to repo
- Domain configured (for PWA installability + Web Push scope)
- Google OAuth credentials (Client ID/Secret) for Supabase Auth

## Success Criteria

- [ ] User can sign up, complete onboarding, receive first push notification within 24h
- [ ] Dashboard shows correct "today" birthdays in user's IANA timezone
- [ ] Persona CRUD works end-to-end with photo upload to Supabase Storage
- [ ] Group CRUD + many-to-many association works
- [ ] Calendar monthly view renders correctly with filters
- [ ] Settings persist profile (name, avatar, DOB, timezone) and global notification toggle
- [ ] Daily pg_cron/Edge Function executes without errors (check Supabase logs)
- [ ] Web Push delivered to subscribed devices (test with `web-push` CLI)
- [ ] PWA installable on iOS Safari + Android Chrome (Lighthouse PWA score ≥ 90)
- [ ] RLS policies block cross-user data access (automated test)
- [ ] Bundle size < 200KB gzipped (Netlify Free tier friendly)