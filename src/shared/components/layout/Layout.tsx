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
 * All three are gone. Navigation is the floating pill; account/settings lives
 * on a single glass avatar pinned top-right. Settings is not a tab, so the
 * pill stays at four items instead of five — past four the labels stop being
 * readable at 9px and the pill turns into a drawer.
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
      {/* Account entry point, replacing the top bar + hamburger + user menu */}
      <Link
        to="/settings"
        aria-label="Ajustes"
        className="fixed z-[100] h-9 w-9 overflow-hidden rounded-full
                   grid place-items-center text-sm font-semibold text-[var(--color-ink)]
                   bg-[var(--color-nav-fill)]
                   border border-[var(--color-glass-border)]
                   backdrop-blur-[16px] backdrop-saturate-[180%]
                   [-webkit-backdrop-filter:blur(16px)_saturate(180%)]
                   shadow-[var(--shadow-nav)]
                   transition-transform duration-150 ease active:scale-95"
        style={{
          top: 'calc(12px + env(safe-area-inset-top))',
          right: 'max(16px, env(safe-area-inset-right))',
        }}
      >
        <Avatar src={avatarUrl} name={displayName} />
      </Link>

      <main className="flex-1">
        <Outlet />
      </main>

      <BottomNav />
    </div>
  );
}