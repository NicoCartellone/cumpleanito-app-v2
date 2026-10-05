import { Outlet, Link } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/store/authStore';
import Avatar from '@/shared/components/ui/Avatar';
import BottomNav from './BottomNav';

/**
 * App shell.
 *
 * The reference app has no header at all — the top edge is just page padding
 * plus the glow backdrop. The previous version of this shell was the opposite:
 * a 64px sticky top bar, a desktop inline nav, and a hamburger for mobile.
 *
 * All three are gone. Navigation is the floating pill; account/settings is a
 * single avatar on a top band. Settings is not a tab, so the pill stays at
 * four items instead of five — past four the labels stop being readable at
 * 9px and the pill turns into a drawer.
 *
 * The avatar band scrolls away with the page. It was `fixed`, then briefly
 * `sticky`, and both were wrong: an always-on-top button over a content-first
 * app reads as an overlay rather than as part of the page, and on a long month
 * grid it just sits there covering the corner of whatever section you reached.
 * Being an ordinary block in the flow means it behaves like the top of the
 * document — it participates in scroll, leaves no gap to compensate for, and
 * the only thing pinned to the viewport is the bottom pill, which is where a
 * thumb already is.
 */
export default function Layout() {
  const { user, profile } = useAuthStore();

  // profile.avatar_url first: that is the field Settings writes to via
  // updateProfile, so it holds the photo the user actually chose. The OAuth
  // provider avatar in user_metadata is only a seed from signup and never
  // changes when they edit their picture. Reading metadata alone meant an
  // uploaded avatar never appeared here at all.
  const avatarUrl =
    profile?.avatar_url ?? (user?.user_metadata?.avatar_url as string | undefined);

  const displayName =
    profile?.display_name ??
    (user?.user_metadata?.full_name as string | undefined) ??
    user?.email ??
    '';

  return (
    <div className="min-h-dvh">
      <header
        className="relative z-[100] bg-gradient-to-b
                   from-[rgb(26_10_46/0.88)] via-[rgb(26_10_46/0.55)] to-transparent"
        style={{ paddingTop: 'calc(12px + env(safe-area-inset-top))' }}
      >
        <div className="shell flex justify-end pb-3">
          <Link
            to="/settings"
            aria-label="Ajustes"
            className="h-9 w-9 overflow-hidden rounded-full
                       border border-[var(--color-glass-border)]
                       bg-[var(--color-nav-fill)]
                       backdrop-blur-[16px] backdrop-saturate-[180%]
                       [-webkit-backdrop-filter:blur(16px)_saturate(180%)]
                       shadow-[var(--shadow-nav)]
                       transition-transform duration-150 ease active:scale-95"
          >
            <Avatar
              src={avatarUrl}
              name={displayName}
              className="h-9 w-9 text-sm font-semibold text-[var(--color-ink)]"
            />
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <BottomNav />
    </div>
  );
}