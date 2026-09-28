# Design: cumpleanito-mvp

## Technical Approach

Clean Architecture on Supabase (PostgreSQL + RLS + Edge Functions + pg_cron) + Screaming Architecture frontend (React + TypeScript + Vite). The design follows the proposal's scope: zero-friction onboarding → PWA install → daily Web Push at 9 AM in user's timezone → one-tap WhatsApp. Key technical decisions: Zustand for global client state, React Query for server state, date-fns-tz for IANA timezone math, custom Service Worker via `vite-plugin-pwa` injectManifest.

## Architecture Decisions

### Decision: Database Isolation Strategy

**Choice**: Row Level Security (RLS) on every table with `user_id` foreign key to `auth.users`
**Alternatives considered**: Application-level filtering, separate schemas per user
**Rationale**: RLS enforces security at the database level — zero risk of cross-user leaks even if application code has bugs. Supabase Auth integrates natively (`auth.uid()`). Simpler than app-layer filtering.

### Decision: Timezone Handling

**Choice**: Store IANA timezone in `profiles.timezone` (e.g., `America/Argentina/Buenos_Aires`). All "today" calculations done in Edge Function using `date-fns-tz` logic via SQL `AT TIME ZONE`.
**Alternatives considered**: UTC-only storage with client-side conversion, browser timezone detection only
**Rationale**: Server-side calculation in Edge Function ensures notifications fire at correct local 9 AM regardless of client state. `date-fns-tz` on frontend for display consistency.

### Decision: Web Push Subscription Key

**Choice**: Idempotent upsert by `endpoint_hash` (SHA-256 of endpoint) in `push_subscriptions`
**Alternatives considered**: Raw endpoint as PK, composite (user_id, endpoint)
**Rationale**: Endpoint URLs can be long (>200 chars); hashing gives fixed-length index. Prevents duplicate subscriptions when user re-subscribes. Cleanup job uses hash for efficient 404/410 marking.

### Decision: Notification Payload Structure

**Choice**: Single grouped payload per user containing `today` array + `upcoming` array (next 7 days)
**Alternatives considered**: One notification per birthday, separate today/upcoming notifications
**Rationale**: Reduces push frequency (user gets 1 notification/day max). Groups today + upcoming in one actionable card. Payload < 4KB (Web Push limit).

### Decision: pg_cron vs External Scheduler

**Choice**: pg_cron (9 AM UTC daily) → Edge Function. Fallback: cron-job.org / GitHub Actions if pg_cron unavailable on Supabase Free tier
**Alternatives considered**: Only external scheduler, Supabase scheduled functions (not GA)
**Rationale**: pg_cron runs inside DB, zero network latency, transactional with data. Documented fallback for Free tier users.

### Decision: Photo Storage

**Choice**: Supabase Storage bucket `avatars` with RLS policy `bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text`
**Alternatives considered**: Base64 in DB, external CDN
**Rationale**: Integrated auth, RLS on storage objects, automatic CDN, 1GB free tier. Client-side compression (max 512KB) before upload.

### Decision: State Management Split

**Choice**: Zustand (global UI/client state: auth, toasts, modals, filters) + React Query (server state: people, groups, profiles with caching/mutations)
**Alternatives considered**: Redux Toolkit, Jotai, pure React Query
**Rationale**: Zustand simpler for ephemeral UI state (no boilerplate). React Query handles server cache, deduping, retries, stale-while-revalidate natively. No overlap.

### Decision: PWA Strategy

**Choice**: `vite-plugin-pwa` injectManifest → custom `public/sw.ts` for push events + navigation fallback
**Alternatives considered**: Workbox generateSW, no SW (browser push only)
**Rationale**: injectManifest gives full control over push/notificationclick handlers. generateSW doesn't support custom push logic. Navigation fallback enables SPA routing offline.

---

## Data Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                        DAILY CRON (9 AM UTC)                    │
│  pg_cron ──→ Edge Function: send_daily_birthday_notifications  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  For each user with active push_subscription:                   │
│  1. SELECT profiles.timezone WHERE id = user_id                 │
│  2. Calculate "today" in that TZ: (NOW() AT TIME ZONE tz)::DATE │
│  3. Query people WHERE (birth_month, birth_day) IN              │
│     generate_series(today, today + 7 days)                      │
│  4. Build payload { today: [...], upcoming: [...] }             │
│  5. web-push.sendNotification(sub, payload, { vapidDetails })   │
│  6. Handle response: 404/410 → mark inactive; 429 → backoff    │
│  7. Upsert meta.notification_stats (sent, failed, timestamp)   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  SERVICE WORKER (on device)                                     │
│  push event ──→ self.registration.showNotification()            │
│  notificationclick ──→ focus window or clients.openWindow(url)  │
└─────────────────────────────────────────────────────────────────┘
```

**Frontend Data Flow (Personas CRUD example):**
```
User Action (create person)
    │
    ▼
usePeopleStore.addPerson() ───→ React Query mutation (supabase.from('people').insert())
    │                                       │
    │                                       ▼
    │                              RLS Policy Check (user_id = auth.uid())
    │                                       │
    ▼                                       ▼
Optimistic UI Update ────────────────→ Server Confirmation
    │                                       │
    └─────────────────→ React Query cache invalidation ──→ Refetch lists
```

---

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `supabase/migrations/001_initial_schema.sql` | Create | All tables, indexes, RLS policies, triggers, pg_cron job |
| `supabase/migrations/002_storage_buckets.sql` | Create | Avatars bucket + RLS policies |
| `supabase/functions/send_daily_birthday_notifications/index.ts` | Create | Main Edge Function: daily notification logic |
| `supabase/functions/subscribe_push/index.ts` | Create | Idempotent push subscription upsert |
| `supabase/functions/unsubscribe_push/index.ts` | Create | Mark subscription inactive |
| `supabase/config.toml` | Create | Supabase project config |
| `src/features/auth/` | Create | LoginForm, RegisterForm, OAuthButtons, useAuth, useSession, protected routes |
| `src/features/onboarding/` | Create | PWA install detection, notification permission, Web Push subscription flow |
| `src/features/people/` | Create | PeopleList, PersonCard, PersonForm, PersonDetail, usePeople, usePerson, CRUD API |
| `src/features/groups/` | Create | GroupsList, GroupCard, GroupForm, GroupDetail, useGroups, useGroup, CRUD API |
| `src/features/calendar/` | Create | CalendarGrid, DayCell, BirthdayBottomSheet, useCalendar, useBirthdaysForMonth |
| `src/features/settings/` | Create | ProfileForm, NotificationSettings, useProfile, useSettings |
| `src/features/notifications/` | Create | NotificationToggle, OnboardingSteps, usePushSubscription, useNotificationPermission |
| `src/shared/ui/` | Create | Radix + Tailwind primitives: Button, Input, Select, Dialog, Sheet, Toast, Avatar, Badge |
| `src/shared/lib/supabase.ts` | Create | Supabase browser/client/server clients |
| `src/shared/lib/date-utils.ts` | Create | date-fns-tz helpers: getTodayInTZ, formatInTZ, daysUntil |
| `src/shared/lib/validation.ts` | Create | Zod schemas for Person, Group, Profile, Settings |
| `src/shared/store/authStore.ts` | Create | Zustand: user, session, profile, login, logout, updateProfile |
| `src/shared/store/peopleStore.ts` | Create | Zustand: people[], filters, search, CRUD (persist to IndexedDB) |
| `src/shared/store/groupsStore.ts` | Create | Zustand: groups[], CRUD |
| `src/shared/store/uiStore.ts` | Create | Zustand: toasts, modals, loading states |
| `src/shared/store/calendarStore.ts` | Create | Zustand: currentMonth, filters |
| `src/shared/hooks/` | Create | useDebounce, useMediaQuery, useLocalStorage, useOnlineStatus |
| `src/pages/` | Create | Dashboard, PeopleListPage, PersonDetailPage, CalendarPage, SettingsPage, OnboardingPage, AuthCallbackPage, LoginPage |
| `src/router/` | Create | React Router v7 config, protected routes, layout |
| `public/sw.ts` | Create | Custom SW: push, notificationclick, skipWaiting, clients.claim |
| `vite.config.ts` | Modify | PWA plugin config, VAPID env, injectManifest entry |
| `.env.example` | Create | VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_VAPID_PUBLIC_KEY |
| `netlify.toml` | Create | Build config, SPA redirects, CSP/COOP headers |
| `package.json` | Modify | Add dependencies: @supabase/supabase-js, zustand, @tanstack/react-query, react-hook-form, zod, date-fns, date-fns-tz, web-push, @radix-ui/*, tailwindcss, vite-plugin-pwa |

---

## Interfaces / Contracts

### Database Schema (PostgreSQL)

```sql
-- profiles (extends auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  avatar_url TEXT,
  birth_date DATE,
  timezone TEXT NOT NULL DEFAULT 'America/Argentina/Buenos_Aires',
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- people (birthday contacts)
CREATE TABLE people (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  birth_day SMALLINT NOT NULL CHECK (birth_day BETWEEN 1 AND 31),
  birth_month SMALLINT NOT NULL CHECK (birth_month BETWEEN 1 AND 12),
  birth_year SMALLINT CHECK (birth_year BETWEEN 1900 AND EXTRACT(YEAR FROM CURRENT_DATE)::INT),
  relationship_type TEXT,
  whatsapp TEXT,
  instagram TEXT,
  notes TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- groups (custom categories)
CREATE TABLE groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  emoji TEXT,
  color TEXT NOT NULL DEFAULT '#3B82F6',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- people_groups (many-to-many)
CREATE TABLE people_groups (
  person_id UUID NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  PRIMARY KEY (person_id, group_id)
);

-- push_subscriptions (Web Push)
CREATE TABLE push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint_hash BYTEA NOT NULL, -- SHA-256(endpoint)
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, endpoint_hash)
);

-- notification_preferences (MVP: global toggle only)
CREATE TABLE notification_preferences (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- meta (cron job stats, service role only)
CREATE TABLE meta (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_people_user_id ON people(user_id);
CREATE INDEX idx_people_birth_month_day ON people(user_id, birth_month, birth_day);
CREATE INDEX idx_groups_user_id ON groups(user_id);
CREATE INDEX idx_push_subscriptions_user_active ON push_subscriptions(user_id, is_active);
CREATE INDEX idx_push_subscriptions_endpoint_hash ON push_subscriptions(endpoint_hash);

-- Triggers: updated_at
CREATE OR REPLACE FUNCTION trigger_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END; $$;

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION trigger_updated_at();
CREATE TRIGGER people_updated_at BEFORE UPDATE ON people FOR EACH ROW EXECUTE FUNCTION trigger_updated_at();
CREATE TRIGGER groups_updated_at BEFORE UPDATE ON groups FOR EACH ROW EXECUTE FUNCTION trigger_updated_at();
CREATE TRIGGER push_subscriptions_updated_at BEFORE UPDATE ON push_subscriptions FOR EACH ROW EXECUTE FUNCTION trigger_updated_at();
CREATE TRIGGER notification_preferences_updated_at BEFORE UPDATE ON notification_preferences FOR EACH ROW EXECUTE FUNCTION trigger_updated_at();
CREATE TRIGGER meta_updated_at BEFORE UPDATE ON meta FOR EACH ROW EXECUTE FUNCTION trigger_updated_at();

-- Profile creation on auth signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.profiles (id, timezone)
  VALUES (NEW.id, 'America/Argentina/Buenos_Aires')
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.notification_preferences (user_id, enabled)
  VALUES (NEW.id, TRUE)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END; $$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- pg_cron job (run daily 9 AM UTC)
SELECT cron.schedule(
  'daily-birthday-notifications',
  '0 9 * * *',
  $$
  SELECT net.http_post(
    url := 'https://<project-ref>.functions.supabase.co/send_daily_birthday_notifications',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer <service-role-key>"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);
```

### RLS Policies

```sql
-- profiles
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

-- people
ALTER TABLE people ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users CRUD own people" ON people FOR ALL USING (auth.uid() = user_id);

-- groups
ALTER TABLE groups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users CRUD own groups" ON groups FOR ALL USING (auth.uid() = user_id);

-- people_groups
ALTER TABLE people_groups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own relations" ON people_groups
  FOR ALL USING (
    EXISTS (SELECT 1 FROM people WHERE id = person_id AND user_id = auth.uid())
    AND EXISTS (SELECT 1 FROM groups WHERE id = group_id AND user_id = auth.uid())
  );

-- push_subscriptions
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own subscriptions" ON push_subscriptions FOR ALL USING (auth.uid() = user_id);

-- notification_preferences
ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own preferences" ON notification_preferences FOR ALL USING (auth.uid() = user_id);

-- meta (service role only - cron job)
ALTER TABLE meta ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role only" ON meta FOR ALL USING (auth.role() = 'service_role');
```

### Edge Function: send_daily_birthday_notifications

```typescript
// supabase/functions/send_daily_birthday_notifications/index.ts
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import webPush from 'npm:web-push@3.6.6';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);

webPush.setVapidDetails(
  'mailto:admin@cumpleanito.app',
  Deno.env.get('VAPID_PUBLIC_KEY')!,
  Deno.env.get('VAPID_PRIVATE_KEY')!
);

interface PushSubscription {
  endpoint: string;
  p256dh: string;
  auth: string;
}

interface BirthdayPayload {
  today: Array<{ id: string; name: string; age?: number; whatsapp?: string }>;
  upcoming: Array<{ id: string; name: string; daysUntil: number; whatsapp?: string }>;
}

serve(async () => {
  const { data: subs } = await supabase
    .from('push_subscriptions')
    .select('user_id, endpoint, p256dh, auth')
    .eq('is_active', true);

  if (!subs?.length) return new Response('No active subscriptions', { status: 200 });

  // Group by user_id
  const byUser = new Map<string, PushSubscription[]>();
  for (const s of subs) {
    byUser.set(s.user_id, [...(byUser.get(s.user_id) || []), s]);
  }

  let sent = 0, failed = 0, cleaned = 0;

  for (const [userId, userSubs] of byUser) {
    // Get user timezone
    const { data: profile } = await supabase
      .from('profiles')
      .select('timezone')
      .eq('id', userId)
      .single();
    const tz = profile?.timezone || 'America/Argentina/Buenos_Aires';

    // Calculate birthdays in user's TZ
    const { data: birthdays } = await supabase.rpc('get_birthdays_in_range', {
      p_user_id: userId,
      p_timezone: tz,
      p_days_ahead: 7
    });

    if (!birthdays?.length) continue;

    const today = birthdays.filter(b => b.is_today);
    const upcoming = birthdays.filter(b => !b.is_today);

    const payload: BirthdayPayload = { today, upcoming };

    // Send to all user's subscriptions (multiple devices)
    for (const sub of userSubs) {
      try {
        await webPush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify(payload)
        );
        sent++;
      } catch (err: any) {
        failed++;
        if (err.statusCode === 404 || err.statusCode === 410) {
          // Subscription expired - mark inactive
          await supabase
            .from('push_subscriptions')
            .update({ is_active: false })
            .eq('user_id', userId)
            .eq('endpoint', sub.endpoint);
          cleaned++;
        } else if (err.statusCode === 429) {
          // Rate limited - could implement backoff
          console.warn(`Rate limited for user ${userId}`);
        }
      }
    }
  }

  // Update stats
  await supabase
    .from('meta')
    .upsert({
      key: 'notification_stats',
      value: { sent, failed, cleaned, timestamp: new Date().toISOString() }
    });

  return new Response(JSON.stringify({ sent, failed, cleaned }), { status: 200 });
});
```

### RPC Function: get_birthdays_in_range

```sql
CREATE OR REPLACE FUNCTION get_birthdays_in_range(
  p_user_id UUID,
  p_timezone TEXT,
  p_days_ahead INT DEFAULT 7
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  birth_day SMALLINT,
  birth_month SMALLINT,
  birth_year SMALLINT,
  whatsapp TEXT,
  age INT,
  is_today BOOLEAN,
  days_until INT
) LANGUAGE plpgsql AS $$
DECLARE
  today_date DATE := (CURRENT_DATE AT TIME ZONE p_timezone)::DATE;
  end_date DATE := today_date + p_days_ahead;
BEGIN
  RETURN QUERY
  SELECT
    p.id,
    p.name,
    p.birth_day,
    p.birth_month,
    p.birth_year,
    p.whatsapp,
    CASE
      WHEN p.birth_year IS NOT NULL THEN
        EXTRACT(YEAR FROM AGE(today_date, make_date(p.birth_year, p.birth_month, p.birth_day)))::INT
    END as age,
    (p.birth_month = EXTRACT(MONTH FROM today_date)::INT AND p.birth_day = EXTRACT(DAY FROM today_date)::INT) as is_today,
    CASE
      WHEN (p.birth_month, p.birth_day) >= (EXTRACT(MONTH FROM today_date)::INT, EXTRACT(DAY FROM today_date)::INT) THEN
        (make_date(EXTRACT(YEAR FROM today_date)::INT, p.birth_month, p.birth_day) - today_date)
      ELSE
        (make_date(EXTRACT(YEAR FROM today_date)::INT + 1, p.birth_month, p.birth_day) - today_date)
    END as days_until
  FROM people p
  WHERE p.user_id = p_user_id
    AND (p.birth_month, p.birth_day) IN (
      SELECT (EXTRACT(MONTH FROM d)::INT, EXTRACT(DAY FROM d)::INT)
      FROM generate_series(today_date, end_date, '1 day') as d
    )
  ORDER BY is_today DESC, days_until ASC;
END; $$;
```

### Frontend Types

```typescript
// src/features/people/types.ts
export interface Person {
  id: string;
  user_id: string;
  name: string;
  birth_day: number;
  birth_month: number;
  birth_year?: number;
  relationship_type?: string;
  whatsapp?: string;
  instagram?: string;
  notes?: string;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
  age?: number; // computed
  days_until?: number; // computed
  is_today?: boolean; // computed
  groups?: Group[];
}

export interface PersonFormData {
  name: string;
  birth_day: number;
  birth_month: number;
  birth_year?: number;
  relationship_type?: string;
  whatsapp?: string;
  instagram?: string;
  notes?: string;
  avatar?: File;
  group_ids: string[];
}

// src/features/groups/types.ts
export interface Group {
  id: string;
  user_id: string;
  name: string;
  emoji?: string;
  color: string;
  created_at: string;
  updated_at: string;
}

// src/features/auth/types.ts
export interface Profile {
  id: string;
  full_name?: string;
  avatar_url?: string;
  birth_date?: string;
  timezone: string;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

// src/features/notifications/types.ts
export interface PushSubscription {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  is_active: boolean;
}
```

### VAPID Key Management

```bash
# Generate once (never commit private key)
npx web-push generate-vapid-keys

# Output:
# Public Key:  BEl62iU... (add to .env as VITE_VAPID_PUBLIC_KEY)
# Private Key: U4x... (store in Supabase Vault only)
```

**Environment Variables:**
| Variable | Frontend (Netlify) | Edge Function (Supabase Secrets) |
|----------|-------------------|----------------------------------|
| `VITE_VAPID_PUBLIC_KEY` | ✅ | ❌ |
| `VAPID_PUBLIC_KEY` | ❌ | ✅ (for web-push lib) |
| `VAPID_PRIVATE_KEY` | ❌ | ✅ (for web-push lib) |
| `SUPABASE_URL` | ✅ | ✅ |
| `SUPABASE_ANON_KEY` | ✅ | ❌ |
| `SUPABASE_SERVICE_ROLE_KEY` | ❌ | ✅ |

---

## Testing Strategy

| Layer | What to Test | Approach |
|-------|-------------|----------|
| **Unit** | Date utils (getTodayInTZ, daysUntil, age calculation) | Vitest + date-fns-tz, test DST boundaries (Mar/Nov), leap years, year rollover |
| **Unit** | Zod validation schemas (Person, Group, Profile) | Vitest: valid/invalid inputs, edge cases (Feb 29, year bounds) |
| **Unit** | Zustand stores (actions, persistence, selectors) | Vitest: mock IndexedDB, test optimistic updates |
| **Integration** | RLS policies (cross-user isolation) | Supabase local dev: create 2 users, verify SELECT/INSERT/UPDATE/DELETE blocked |
| **Integration** | Edge Function: send_daily_birthday_notifications | Supabase local: mock web-push, verify payload structure, 404/410 cleanup |
| **Integration** | RPC get_birthdays_in_range | Supabase local: seed data across timezones, verify correct "today" per TZ |
| **E2E** | Auth flow (signup → onboarding → dashboard) | Playwright: real Supabase project, test email/password + Google OAuth |
| **E2E** | PWA install + Web Push subscription | Playwright: Chrome + Firefox, verify SW registration, push event, notification click |
| **E2E** | Persona CRUD + photo upload | Playwright: create/edit/delete, verify Storage upload, RLS |
| **E2E** | Calendar navigation + filters | Playwright: month nav, group filter, search, day click → bottom sheet |

---

## Migration / Rollout

1. **Database**: Run migrations in order via `supabase db push` (local) → `supabase migration up` (prod)
2. **Edge Functions**: Deploy via `supabase functions deploy send_daily_birthday_notifications` (and subscribe/unsubscribe)
3. **Secrets**: Set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` in Supabase Dashboard → Edge Functions → Secrets
4. **pg_cron**: Enable in Supabase Dashboard → Database → Extensions → pg_cron, then run migration 001
5. **Frontend**: Deploy to Netlify (auto on push to main). Set env vars in Netlify Dashboard.
6. **VAPID**: Generate once, add public to both Netlify + Supabase Secrets, private to Supabase Secrets only.
7. **Verification**: Check Supabase Logs → Edge Functions for daily execution. Test with `web-push` CLI.

**Rollback**: See proposal.md lines 74-80 (revert branch, down migrations, delete functions, revoke VAPID, SW unregister).

---

## Open Questions

- [ ] **pg_cron on Free tier**: Confirm if Supabase Free includes pg_cron (docs say Pro only). If not, implement GitHub Actions fallback workflow in repo.
- [ ] **iOS Safari Web Push**: iOS 16.4+ supports push in installed PWAs only. Onboarding must detect `display-mode: standalone` reliably. Test on real iOS device.
- [ ] **Subscription re-registration**: On app focus, check if subscription exists and is active; if not, re-subscribe silently. Design this flow.
- [ ] **Bundle size target**: <200KB gzipped. Need to audit dependencies (Radix, date-fns-tz, web-push) and consider dynamic imports for heavy features.
- [ ] **Avatar upload UX**: Client-side compression (canvas → blob ≤512KB) before Supabase Storage upload. Handle EXIF orientation.
- [ ] **Notification permission timing**: Request permission AFTER PWA install prompt (iOS requirement). Design onboarding step order.
- [ ] **Timezone selector UX**: Use IANA timezone list (400+ entries). Consider searchable select or geoip fallback for default.

---

## Summary

- **Approach**: Clean Architecture (Supabase backend) + Screaming Architecture (React frontend) with RLS-enforced isolation, server-side timezone calculation, and Web Push via custom Service Worker.
- **Key Decisions**: 8 documented (RLS isolation, IANA timezone storage, endpoint_hash dedup, grouped payload, pg_cron with fallback, Supabase Storage, Zustand+React Query split, injectManifest PWA).
- **Files Affected**: ~35 new files (migrations, Edge Functions, features, shared lib/store/hooks, pages, router, SW, config), 2 modified (vite.config.ts, package.json).
- **Testing Strategy**: Unit (date utils, validation, stores), Integration (RLS, Edge Function, RPC), E2E (auth, PWA/push, CRUD, calendar).
- **Next Step**: Ready for task breakdown (sdd-tasks).