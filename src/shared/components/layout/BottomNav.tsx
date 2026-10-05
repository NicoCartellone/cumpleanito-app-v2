import { NavLink } from 'react-router-dom';
import { Home, CalendarDays, Users, LayoutGrid } from 'lucide-react';

/**
 * Floating bottom navigation.
 *
 * The reference app solved "content scrolls behind a fixed pill" by putting
 * `pointer-events: none` on the pill and `auto` on each button, then
 * compensating for the lost gesture with hand-written touch handlers that
 * mutated `scrollTop` by hand (`touch-action: none` + a 3px threshold).
 *
 * That hack is not reproduced here. `pointer-events: none` already lets a
 * swipe that lands between two buttons fall through to the document and
 * scroll natively — no JS, no momentum loss, and pull-to-refresh survives.
 * The reference version actually broke pull-to-refresh by combining it with
 * `touch-action: none`.
 */

interface NavItem {
  to: string;
  label: string;
  icon: typeof Home;
  end?: boolean;
}

const navItems: NavItem[] = [
  { to: '/', label: 'Inicio', icon: Home, end: true },
  { to: '/calendar', label: 'Calendario', icon: CalendarDays },
  { to: '/people', label: 'Personas', icon: Users },
  { to: '/groups', label: 'Grupos', icon: LayoutGrid },
];

export default function BottomNav() {
  return (
    <nav
      aria-label="Navegación principal"
      className="fixed left-1/2 z-[100] -translate-x-1/2 flex items-center justify-evenly
                 w-[min(520px,calc(100%-var(--nav-inset)))] h-[var(--nav-h)]
                 px-3 rounded-[var(--radius-nav)]
                 bg-[var(--color-nav-fill)]
                 border border-[var(--color-glass-border)]
                 shadow-[var(--shadow-nav)]
                 backdrop-blur-[16px] backdrop-saturate-[180%]
                 [-webkit-backdrop-filter:blur(16px)_saturate(180%)]
                 pointer-events-none select-none"
      style={{ bottom: 'calc(var(--nav-gap) + env(safe-area-inset-bottom))' }}
    >
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            `pointer-events-auto flex flex-col items-center justify-center gap-[3px]
             w-[68px] h-12 rounded-[var(--radius-panel)] no-underline
             transition-[background-color,border-color,color] duration-150 ease
             ${
               isActive
                 ? 'text-[var(--color-primary)] bg-[var(--color-primary-light)] border border-[var(--color-primary-light)]'
                 : 'text-white/65 hover:bg-[var(--color-glass-hover)] border border-transparent'
             }`
          }
        >
          {({ isActive }) => (
            <>
              <item.icon
                className={`h-[22px] w-[22px] transition-transform duration-150 ${
                  isActive ? 'scale-105' : ''
                }`}
                strokeWidth={2}
                aria-hidden
              />
              <span className="text-[9px] font-semibold tracking-[0.04em]">
                {item.label}
              </span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}