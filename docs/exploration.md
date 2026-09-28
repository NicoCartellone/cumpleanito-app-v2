# Exploration: cumpleanito-app-v2 Birthday Tracking PWA

> **Core Vision**: "Not a birthday calendar, but an assistant that ensures you don't forget important people and helps you act in time."

---

## 1. Architecture Patterns Comparison

| Aspect | Clean Architecture | Hexagonal (Ports & Adapters) | Screaming Architecture |
|--------|-------------------|------------------------------|------------------------|
| **Core Idea** | Concentric rings with strict dependency rules | Define ports (interfaces), write adapters | Folder structure screams the domain |
| **Internal Structure** | Prescribed: Entities → Use Cases → Interface Adapters → Frameworks | Not prescribed — domain is "inside the hexagon" | Feature-first folders, not layer-first |
| **Business Rules Location** | Entities (inner ring) | Anywhere inside | Co-located with features |
| **Learning Curve** | Higher | Lower | Lowest |
| **Boilerplate** | More | Less | Minimal |
| **Testability** | Excellent (each ring testable) | Excellent (mock ports) | Good (feature-isolated) |
| **Best For** | Large enterprise, many use cases, team scaling | Medium projects, clear boundaries | Small-to-medium, domain-rich apps |

### Recommendation: **Modified Clean Architecture + Screaming Architecture Hybrid**

For this project:
- **Use Clean Architecture rings** for backend (domain isolation, testability)
- **Use Screaming Architecture** for frontend folder structure (features scream)
- **Why**: Birthday tracking is domain-rich (persons, groups, notifications, gifts, checklists). The hybrid gives testability where it matters (backend notification logic, gift suggestion algorithms) while keeping frontend intuitive.

---

## 2. Tech Stack Recommendation

### Frontend (PWA)
| Layer | Choice | Reasoning |
|-------|--------|-----------|
| Framework | **React 18 + TypeScript + Vite** | User specified, mature ecosystem |
| PWA Plugin | **vite-plugin-pwa** (Workbox) | Zero-config, injectManifest for custom SW, excellent docs |
| State | **Zustand or Jotai** | Lightweight, no boilerplate, works offline-first |
| UI | **Radix UI + Tailwind CSS** | Accessible, unstyled primitives, great for PWA |
| Forms | **React Hook Form + Zod** | Type-safe validation, minimal bundle |
| Date/Time | **date-fns + date-fns-tz** | Lightweight, timezone-aware for notifications |

### Backend
| Option | Pros | Cons | Verdict |
|--------|------|------|---------|
| **Supabase (Postgres + Auth + Edge Functions + Cron)** | All-in-one, free tier generous, pg_cron native, realtime, no server management | Vendor lock-in (mitigated by SQL std), Edge Functions cold starts | **✅ RECOMMENDED** |
| Node.js/Express + Railway | Full control, Node ecosystem | Manage server, DB, auth separately, Railway peak-hour deploy limits on free | ❌ |
| Node.js/Fastify + Railway | Fast, schema validation | Same as Express + less middleware | ❌ |
| Hono + Cloudflare Workers | Edge-native, tiny bundle | No Node.js ecosystem, D1 SQLite not Postgres | ⚠️ Future V3 |
| NestJS | Enterprise DI, structure | Heavy, overkill for this scope | ❌ |

### Database: **Supabase PostgreSQL**
- Free tier: 500 MB database, 50k MAU, unlimited API requests
- Built-in: Auth (Google + email/password), Row Level Security, Realtime, Storage, Edge Functions, pg_cron
- **pg_cron + pg_net** = native notification scheduling without external queue

### Auth: **Supabase Auth**
- Google OAuth + Email/Password built-in
- JWT-based, Row Level Security integrates with Postgres policies
- Free tier: 50k MAU (plenty for MVP)
- Identity linking: add password to OAuth accounts

### Push Notifications: **Web Push Protocol + VAPID + Supabase Edge Functions**
- `web-push` library (Node.js) in Edge Functions
- VAPID keys generated once, stored in Supabase Vault
- Subscriptions stored in `push_subscriptions` table with user_id
- **iOS 16.4+**: Works only when PWA installed to Home Screen

### Hosting
| Layer | Choice | Free Tier |
|-------|--------|-----------|
| Frontend | **Vercel Hobby** (or Netlify) | Unlimited personal, custom domains, 100 GB bandwidth |
| Backend | **Supabase** (includes DB, Auth, Functions, Cron) | 500 MB DB, 5 GB egress, 50k MAU |
| Alternative Backend | **Railway** (if custom Node needed) | $5 credit/mo, but peak-hour deploy restrictions |

---

## 3. Data Model Sketch

```sql
-- Core Tables
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  timezone TEXT DEFAULT 'UTC',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE persons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  birth_date DATE NOT NULL, -- No year for recurring, or with year for age
  photo_url TEXT,
  relationship_type TEXT CHECK (relationship_type IN ('family', 'friend', 'acquaintance', 'colleague', 'other')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT, -- Hex for UI
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE person_groups (
  person_id UUID REFERENCES persons(id) ON DELETE CASCADE,
  group_id UUID REFERENCES groups(id) ON DELETE CASCADE,
  PRIMARY KEY (person_id, group_id)
);

-- Notification Preferences (per relationship type)
CREATE TABLE notification_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  relationship_type TEXT NOT NULL, -- 'family', 'friend', 'acquaintance', etc.
  days_before INTEGER[] DEFAULT ARRAY[14, 7, 1, 0], -- e.g., family: 14/7/1/0
  time_of_day TIME DEFAULT '09:00', -- User's local time
  enabled BOOLEAN DEFAULT TRUE,
  UNIQUE (user_id, relationship_type)
);

-- Push Subscriptions (for Web Push)
CREATE TABLE push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, endpoint)
);

-- V2: Gift Ideas
CREATE TABLE gift_ideas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID REFERENCES persons(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  estimated_price DECIMAL(10,2),
  url TEXT,
  status TEXT DEFAULT 'idea', -- 'idea', 'bought', 'wrapped', 'given'
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- V2: Preparation Checklist
CREATE TABLE checklist_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID REFERENCES persons(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  type TEXT CHECK (type IN ('buy_gift', 'write_message', 'organize_outing', 'buy_cake', 'custom')),
  completed BOOLEAN DEFAULT FALSE,
  due_date DATE, -- Relative to birthday
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- V2: Generated Messages
CREATE TABLE generated_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID REFERENCES persons(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  tone TEXT CHECK (tone IN ('casual', 'affectionate', 'funny', 'formal')),
  content TEXT NOT NULL,
  used BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- V3: Shared Groups (Collaborative)
CREATE TABLE shared_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  owner_id UUID REFERENCES users(id) ON DELETE CASCADE,
  invite_code TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE shared_group_members (
  shared_group_id UUID REFERENCES shared_groups(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member', -- 'owner', 'admin', 'member'
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (shared_group_id, user_id)
);

CREATE TABLE shared_persons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shared_group_id UUID REFERENCES shared_groups(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  birth_date DATE NOT NULL,
  photo_url TEXT,
  relationship_type TEXT,
  notes TEXT,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- V3: Group Gifts
CREATE TABLE group_gifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shared_group_id UUID REFERENCES shared_groups(id) ON DELETE CASCADE,
  person_id UUID REFERENCES shared_persons(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  total_price DECIMAL(10,2),
  status TEXT DEFAULT 'collecting', -- 'collecting', 'purchased', 'delivered'
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE group_gift_contributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_gift_id UUID REFERENCES group_gifts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  amount DECIMAL(10,2) NOT NULL,
  contributed_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for Performance
CREATE INDEX idx_persons_user_birthdate ON persons(user_id, birth_date);
CREATE INDEX idx_notification_prefs_user_rel ON notification_preferences(user_id, relationship_type);
CREATE INDEX idx_push_subs_user ON push_subscriptions(user_id);
```

---

## 4. Notification Scheduling Strategy

### The Problem
- Daily cron job needed to check upcoming birthdays
- Must respect user's timezone
- Must respect per-relationship-type preferences (family: 14/7/1/0, friends: 7/1/0, etc.)
- Must send via Web Push (VAPID)

### Solution: **Supabase Cron + Edge Functions**

```
┌─────────────────────────────────────────────────────────────┐
│                    SUPABASE CRON (pg_cron)                  │
│  Runs daily at 00:00 UTC (or configurable)                  │
│  Calls Edge Function: check-upcoming-birthdays              │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                 EDGE FUNCTION: check-upcoming-birthdays     │
│  1. Query persons with birthdays in next 14 days            │
│  2. For each person, calculate days_until_birthday          │
│  3. Check user's notification_preferences for that          │
│     relationship_type                                       │
│  4. If days_until_birthday IN days_before array → queue     │
│  5. Call web-push library to send notification              │
│  6. Handle VAPID, subscription expiration, errors           │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      WEB PUSH DELIVERY                       │
│  - VAPID keys from Supabase Vault                           │
│  - Subscriptions from push_subscriptions table              │
│  - Payload: { title, body, icon, badge, data: { personId } }│
│  - Service Worker handles click → navigate to person detail │
└─────────────────────────────────────────────────────────────┘
```

### Cron Schedule
```sql
-- Daily at 00:00 UTC (adjust to cover all timezones)
-- Or run every hour for more granularity
SELECT cron.schedule(
  'check-birthdays-daily',
  '0 0 * * *',  -- Daily at midnight UTC
  $$
  SELECT net.http_post(
    url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'project_url') || '/functions/v1/check-upcoming-birthdays',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'publishable_key')
    ),
    body := '{}'::jsonb
  );
  $$
);
```

### Timezone Handling
- Store `timezone` on `users` table (IANA format: 'America/Argentina/Buenos_Aires')
- In Edge Function: convert UTC now to user's timezone
- Calculate `days_until_birthday` in user's local date
- Send notification at user's configured `time_of_day` (default 09:00 local)

### Idempotency & Deduplication
- Track sent notifications in `notification_log` table
- Unique constraint: `(user_id, person_id, days_before, date_sent)`
- Prevents duplicate sends if cron runs twice

---

## 5. PWA Setup (vite-plugin-pwa)

### Configuration
```typescript
// vite.config.ts
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    VitePWA({
      strategies: 'injectManifest', // Custom SW for full control
      srcDir: 'src',
      filename: 'sw.ts',
      manifest: {
        name: 'Cumpleañito',
        short_name: 'Cumple',
        description: 'Tu asistente de cumpleaños - Nunca olvides a los importantes',
        theme_color: '#E91E63',
        background_color: '#FFF0F5',
        display: 'standalone',
        scope: '/',
        start_url: '/',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
        ],
        categories: ['lifestyle', 'productivity'],
        shortcuts: [
          { name: 'Agregar cumpleaños', url: '/persons/new', icons: [{ src: '/icons/plus.png', sizes: '192x192' }] },
          { name: 'Próximos 7 días', url: '/dashboard?range=7', icons: [{ src: '/icons/calendar.png', sizes: '192x192' }] }
        ]
      },
      workbox: {
        // Runtime caching for API calls
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/.*\.supabase\.co\/rest\/v1\/.*/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-cache',
              expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 }, // 24h
              networkTimeoutSeconds: 10
            }
          },
          {
            urlPattern: /^https:\/\/.*\.supabase\.co\/storage\/v1\/object\/public\/.*/,
            handler: 'CacheFirst',
            options: { cacheName: 'images-cache', expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 * 30 } }
          }
        ]
      }
    })
  ]
});
```

### Custom Service Worker (injectManifest)
```typescript
// src/sw.ts
import { cacheNames, clientsClaim } from 'workbox-core';
import { registerRoute, setDefaultHandler, setCatchHandler } from 'workbox-routing';
import { NetworkFirst, CacheFirst, StaleWhileRevalidate } from 'workbox-strategies';
import { precacheAndRoute } from 'workbox-precaching';
import { skipWaiting } from 'workbox-core';

declare const self: ServiceWorkerGlobalScope;

// Precache Vite assets
precacheAndRoute(self.__WB_MANIFEST);

// Skip waiting to activate immediately
skipWaiting();
clientsClaim();

// API: NetworkFirst (fresh data, fallback to cache)
registerRoute(
  ({ url }) => url.origin.includes('supabase.co') && url.pathname.startsWith('/rest/v1/'),
  new NetworkFirst({
    cacheName: 'api-cache',
    networkTimeoutSeconds: 10,
    plugins: [{ cacheWillUpdate: async ({ response }) => response.ok ? response : null }]
  })
);

// Images: CacheFirst
registerRoute(
  ({ url }) => url.pathname.includes('/storage/v1/object/public/'),
  new CacheFirst({ cacheName: 'images-cache' })
);

// Navigation: StaleWhileRevalidate for app shell
registerRoute(
  ({ request }) => request.mode === 'navigate',
  new StaleWhileRevalidate({ cacheName: 'app-shell' })
);

// Push notification handling
self.addEventListener('push', (event) => {
  if (!event.data) return;
  const data = event.data.json();
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: data.icon || '/icon-192.png',
      badge: data.badge || '/badge-72.png',
      data: data.data,
      tag: data.data?.personId,
      requireInteraction: true,
      actions: [
        { action: 'view', title: 'Ver detalle' },
        { action: 'dismiss', title: 'Descartar' }
      ]
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  if (event.action === 'view' && event.notification.data?.personId) {
    event.waitUntil(clients.openWindow(`/persons/${event.notification.data.personId}`));
  }
});
```

### Install Prompt UX
- Use `registerSW({ onNeedRefresh })` from `virtual:pwa-register/react`
- Show custom "Install App" banner after 2 visits (localStorage counter)
- **iOS**: Detect `navigator.standalone` and show "Add to Home Screen" guide with screenshots

---

## 6. Auth Strategy: Supabase Auth

### Why Supabase Auth (not NextAuth, Firebase, Custom JWT)
| Factor | Supabase Auth | NextAuth | Firebase Auth | Custom JWT |
|--------|---------------|----------|---------------|------------|
| **Google + Email/Password** | ✅ Native | ✅ | ✅ | Manual |
| **Postgres RLS Integration** | ✅ Native | ❌ | ❌ | Manual |
| **Free Tier MAU** | 50,000 | N/A (self-host) | 10,000 | Unlimited |
| **Identity Linking** | ✅ `updateUser({password})` | Manual | ✅ | Manual |
| **Session Management** | JWT + Refresh tokens | JWT | JWT | Manual |
| **Vendor Lock-in** | Medium (SQL std) | Low | High | None |
| **Maintenance** | Zero | Self-host | Zero | High |

### Implementation
```typescript
// supabase/client.ts
import { createBrowserClient } from '@supabase/ssr';

export const supabase = createBrowserClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.VITE_SUPABASE_ANON_KEY!
);

// Auth hooks
export async function signInWithGoogle() {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${window.location.origin}/auth/callback` }
  });
}

export async function signUpWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signUp({ email, password });
}

export async function linkPasswordToOAuth(password: string) {
  const { data, error } = await supabase.auth.updateUser({ password });
}
```

### RLS Policies (Critical for Multi-tenant)
```sql
-- Enable RLS
ALTER TABLE persons ENABLE ROW LEVEL SECURITY;
ALTER TABLE groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users see own persons" ON persons
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users see own groups" ON groups
  FOR ALL USING (auth.uid() = user_id);

-- Shared groups (V3) need separate policies
```

---

## 7. Free Tier Limits Analysis

| Resource | Supabase Free | Vercel Hobby | Netlify Free | Railway Free | Notes |
|----------|---------------|--------------|--------------|--------------|-------|
| **Database** | 500 MB Postgres | ❌ (marketplace) | 128 MB (Neon) | 500 MB (ephemeral) | Supabase wins |
| **Auth MAU** | 50,000 | N/A | N/A | N/A | Plenty for MVP |
| **API Requests** | Unlimited | N/A | N/A | N/A | No worry |
| **Egress** | 5 GB | 100 GB | 100 GB | 100 GB | 5 GB tight for images |
| **File Storage** | 1 GB | ❌ | ❌ | ❌ | Use for photos |
| **Edge Functions** | 500k invocations | 125k (Hobby) | 125k | N/A | Cron + push = ~30/day |
| **Realtime** | 200 concurrent | ❌ | ❌ | ❌ | Not needed for MVP |
| **Cron Jobs** | ✅ pg_cron | ❌ | ❌ | ✅ (custom) | Supabase native |
| **Custom Domains** | ✅ | ❌ (Pro only) | ✅ | ✅ | Netlify/Vercel Pro needed |
| **Commercial Use** | ✅ | ❌ (Pro only) | ✅ | ✅ | **Vercel Hobby prohibits commercial** |

### Risk: **Vercel Hobby prohibits commercial use**
- If this becomes commercial, must upgrade to Vercel Pro ($20/mo) or use Netlify Free
- **Mitigation**: Start on Netlify Free (allows commercial) or plan for Vercel Pro

### Risk: **Supabase 5 GB egress limit**
- Images (person photos) + API responses + push payloads
- **Mitigation**: 
  - Compress images client-side before upload (target < 100 KB)
  - Use `Cache-Control` headers on storage
  - Monitor via Supabase dashboard

---

## 8. iOS PWA Specifics (Critical for Push)

### Requirements for iOS Push (iOS 16.4+)
1. **HTTPS** (required for Service Worker)
2. **Valid Manifest** with `display: 'standalone'`, icons (192x192, 512x512 maskable)
3. **Service Worker** registered with `scope: '/'`
4. **Added to Home Screen** (mandatory for push permission)
5. **User Interaction** before permission prompt (tap "Enable Notifications" button)

### iOS Installation Flow
```
User visits PWA in Safari/Chrome/Edge
       │
       ▼
Show "Install to Home Screen" guide (custom UI with screenshots)
       │
       ▼
User: Share → "Add to Home Screen" → "Add"
       │
       ▼
User opens from Home Screen (standalone mode)
       │
       ▼
Show "Enable Notifications" button (user-initiated)
       │
       ▼
requestPermission() → native iOS prompt
       │
       ▼
Subscribe to push (VAPID key) → save to Supabase
```

### iOS Limitations to Communicate
| Limitation | Impact | Mitigation |
|------------|--------|------------|
| Push only works from Home Screen | Can't notify browser tab users | Clear onboarding, detect `navigator.standalone` |
| 50 MB storage limit | Offline data capped | IndexedDB cleanup, warn at 80% |
| 7-day inactivity clears data | User loses offline data | Sync to server on every open |
| No background sync | Can't queue offline actions | Queue in IndexedDB, sync on open |
| No silent push | All notifications visible | Design for user-visible only |
| Notification reliability issues | Some reports of stops | Monitor delivery, fallback to email (V3) |

### Detection Code
```typescript
// utils/pwa.ts
export function isIOS(): boolean {
  return /iPad|iPhone|iPod/.test(navigator.userAgent);
}

export function isInstalledOnIOS(): boolean {
  return window.navigator.standalone === true || 
         window.matchMedia('(display-mode: standalone)').matches;
}

export function canRequestPushPermission(): { supported: boolean; reason?: string } {
  if (!('Notification' in window)) return { supported: false, reason: 'Notifications not supported' };
  if (isIOS() && !isInstalledOnIOS()) return { supported: false, reason: 'Must be installed to Home Screen' };
  return { supported: true };
}
```

---

## 9. Offline Strategy

### What Works Offline
| Feature | Strategy |
|---------|----------|
| **View persons/groups** | Cached via `NetworkFirst` (Workbox) |
| **View dashboard** | Cached HTML + API responses |
| **Add/edit persons** | **Optimistic UI** → queue in IndexedDB → sync on online |
| **Mark checklist done** | Local state → sync on online |
| **View gift ideas** | Cached |
| **Compose messages** | Local draft → send on online |

### What Needs Server
| Feature | Why |
|---------|-----|
| **Push notifications** | Requires server to send via Web Push |
| **Auth (login/signup)** | Supabase Auth needs network |
| **Image upload** | Supabase Storage |
| **Shared groups (V3)** | Real-time sync needed |
| **Group gifts (V3)** | Multi-user transactions |

### Implementation
```typescript
// stores/offlineQueue.ts (Zustand + IndexedDB via idb)
interface QueuedAction {
  id: string;
  type: 'create_person' | 'update_person' | 'delete_person' | 'complete_checklist';
  payload: any;
  timestamp: number;
  retries: number;
}

export const useOfflineQueue = create<OfflineState>()(
  persist(
    (set, get) => ({
      queue: [],
      addAction: (action) => set({ queue: [...get().queue, action] }),
      processQueue: async () => {
        if (!navigator.onLine) return;
        for (const action of get().queue) {
          try {
            await syncAction(action);
            get().removeAction(action.id);
          } catch (e) {
            if (action.retries >= 3) get().removeAction(action.id);
            else get().incrementRetries(action.id);
          }
        }
      }
    }),
    { name: 'offline-queue', storage: createIDBStorage() }
  )
);

// Listen for online
window.addEventListener('online', () => useOfflineQueue.getState().processQueue());
```

---

## 10. Risk Identification & Mitigation

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| **iOS push unreliable** | High | High | Clear onboarding, monitor delivery, email fallback V3 |
| **Vercel Hobby commercial ban** | Medium | High | Start on Netlify Free or budget Vercel Pro |
| **Supabase 500 MB DB limit** | Low (MVP) | Medium | Archive old data, compress images, monitor |
| **VAPID key rotation** | Low | High | Store in Vault, document rotation process |
| **Timezone bugs in notifications** | Medium | High | Test with multiple TZ, use date-fns-tz, log all calculations |
| **Cron job misses (Supabase pause)** | Low | Medium | Free projects pause after 1 week inactivity → keep active |
| **Service Worker update loop** | Medium | Medium | Use `prompt` mode, test `skipWaiting` flow |
| **IndexedDB cleared on iOS** | Medium | Medium | Sync to server aggressively, don't rely solely on local |
| **Free tier outgrown** | Medium | Low | Design for migration, keep SQL portable |

---

## 11. MVP Scope Clarification

### MUST HAVE (MVP 1)
- [ ] Google + Email/Password Auth (Supabase Auth)
- [ ] Persons CRUD: name, birth_date, photo, relationship_type, notes
- [ ] Groups CRUD + multi-group membership
- [ ] Dashboard: Today / Next 7 days / Next 30 days
- [ ] Notification Preferences per relationship_type (configurable days_before)
- [ ] Web Push notifications via Supabase Cron + Edge Functions
- [ ] Person Detail: birthday, age, notes, groups, next birthday
- [ ] PWA: installable, offline view, Service Worker
- [ ] iOS "Add to Home Screen" guidance

### SHOULD HAVE (Post-MVP / V2)
- [ ] Gift ideas per person
- [ ] Preparation checklist (buy gift, write message, organize outing, buy cake)
- [ ] Message generator (4 tones)
- [ ] WhatsApp/Instagram deep links
- [ ] Yearly calendar view with filters

### COULD HAVE (V3 Collaborative)
- [ ] Shared groups (invite code)
- [ ] Group gifts with cost splitting
- [ ] Contact import (vCard/CSV)
- [ ] Cross-device sync (already via Supabase)

### WON'T HAVE (V4 AI)
- [ ] AI gift suggestions
- [ ] AI personalized messages
- [ ] Relationship summaries
- [ ] Smart reminders (ML-based)

---

## 12. Key Decisions Needed from User

1. **Frontend state management**: Zustand vs Jotai vs Redux Toolkit? (Recommend Zustand)
2. **UI component library**: Radix + Tailwind vs shadcn/ui vs MUI? (Recommend Radix + Tailwind)
3. **Default notification times**: Confirm family=14/7/1/0, friends=7/1/0, acquaintances=1/0
4. **Default timezone**: Auto-detect from browser vs ask on signup?
5. **Photo storage**: Supabase Storage (1 GB free) vs external (Cloudinary free tier)?
6. **Year in birth_date**: Store year for age calculation, or yearless for recurring? (Store year, calculate age)
7. **Vercel vs Netlify**: Netlify allows commercial on free tier
8. **Language**: Spanish (Rioplatense) primary, English secondary?

---

## 13. Next Steps

1. **Proposal Phase**: Create `proposal.md` with confirmed decisions
2. **Architecture Decision Records**: Document key choices (Supabase, Clean+Screaming hybrid, etc.)
3. **Spec Phase**: Write detailed specs for MVP features
4. **Design Phase**: API contracts, database migrations, UI wireframes
5. **Task Breakdown**: Sprint-ready tasks for implementation

---

*Exploration complete. Ready for proposal phase.*