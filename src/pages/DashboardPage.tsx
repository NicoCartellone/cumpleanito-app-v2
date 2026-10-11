import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Users, MessageSquare, ChevronRight } from 'lucide-react';
import { usePeopleStore } from '@/features/people/store/peopleStore';
import { useGroupsStore } from '@/features/groups/store/groupsStore';
import { formatBirthday, daysUntilNextBirthday, getUpcomingBirthdays } from '@/shared/lib/dates';
import { whatsappUrl } from '@/shared/lib/utils';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import Avatar from '@/shared/components/ui/Avatar';

/** One fallback, defined once. The reference app repeated '🎊' in 4 places. */
const FALLBACK_EMOJI = '🎂';

/** Avatars shown in the hero stack before collapsing to "+N". */
const MAX_STACK = 5; // rebuild: grouped hero

/**
 * "Ana", "Ana y Beto", "Ana, Beto y Carla", up to five by name. Past that the
 * list stops being readable on one line, so it collapses to a count.
 */
function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  if (names.length <= 5) return `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
  return `${names.slice(0, 4).join(', ')} y ${names.length - 4} más`;
}

/**
 * Home.
 *
 * Section order follows the reference app: today banner, then a single
 * dominant hero for the next birthday, then the upcoming list.
 *
 * The previous version of this page led with a 3-card stats row (people /
 * next 7 days / this week). It was dropped because the nav already provides
 * those destinations, and the hero conveys "next 7 days" better than a count
 * does. The counts survive as a line of text in the upcoming card header.
 */

const fadeUp = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
};

export default function DashboardPage() {
  const { people, fetchPeople, loading: peopleLoading } = usePeopleStore();
  const { fetchGroups } = useGroupsStore();

  useEffect(() => {
    fetchPeople();
    fetchGroups();
  }, [fetchPeople, fetchGroups]);

  const today = people.filter((p) => daysUntilNextBirthday(p) === 0);

  /**
   * The hero owns "what is coming"; the banner above owns "what is today".
   * They used to overlap — `next` included today, so on a birthday the page
   * said "Â¡Hoy cumple Ana!" and then, right below, "Próximo cumpleaños: Ana,
   * Â¡Hoy!". Two cards, same person, and the hero spent the most prominent slot
   * on a repeat of the line above it.
   *
   * Excluding today also makes the hero promote itself as each birthday
   * passes: tomorrow's entry is already in the sorted list and simply becomes
   * the soonest. A run of consecutive birthdays rolls forward with no gap and
   * no state.
   *
   * 366 (not 365) so a leap year cannot produce a negative fill width.
   */
  const future = getUpcomingBirthdays(people, 366).filter((b) => b.daysUntil > 0);
  const next = future[0];

  /**
   * Everyone sharing the soonest date. Three people born on the same day is
   * not exotic — siblings, twins, and same-month neighbours all land here — so
   * the hero shows the whole group instead of the first row of the sort.
   */
  const nextGroup = next ? future.filter((b) => b.daysUntil === next.daysUntil) : [];

  // 30 days is a more useful default than 7; notifications still use 7.
  const upcoming = getUpcomingBirthdays(people, 30);

  if (peopleLoading) {
    return (
      <div className="shell flex min-h-[50dvh] flex-col items-center justify-center gap-3">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="h-10 w-10 border-3 border-[var(--color-primary)] border-t-transparent rounded-full"
          aria-label="Cargando cumpleaños"
        />
      </div>
    );
  }

  const isEmpty = people.length === 0;

  // Fraction of the year still to wait. Clamped both ends: the reference app
  // left this unguarded, so a birthday 366 days out rendered a negative
  // width, which browsers discard — the bar silently fell back to its
  // natural width instead of rendering empty.
  const heroProgress = next ? Math.max(0, Math.min(100, ((366 - next.daysUntil) / 366) * 100)) : 0;

  return (
    <div className="shell flex flex-col gap-5 pb-6">
      {/* Today's birthdays */}
      {today.length > 0 && (
        <div className="glass-card border border-[var(--color-primary-light)] bg-[rgb(244_114_182/0.15)] p-4">
          <div className="flex items-center gap-3">
            <span className="text-3xl leading-none" aria-hidden>
              🎂
            </span>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-[var(--color-ink)]">
                ¡Hoy cumple{today.length > 1 ? 'n' : ''} {today.map((p) => p.name).join(', ')}!
              </h2>
              <p className="text-sm text-[var(--color-muted)]">No te olvides de saludar 🎊</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {today.map((person) => {
              const url = whatsappUrl(person);
              if (!url) return null;
              return (
                <a
                  key={person.id}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-[var(--radius-chip)]
                             bg-[var(--color-glass-hover)] px-3 py-1.5 text-sm font-medium
                             text-[var(--color-ink)] transition-transform duration-150 ease active:scale-95"
                >
                  <MessageSquare className="h-4 w-4" aria-hidden />
                  Saludar a {person.name}
                </a>
              );
            })}
          </div>
        </div>
      )}

      {/* Hero — the next birthday. Largest element on the page is the day
          count, not the person; that is the reference app's emphasis. */}
      {next && (
        <motion.section
          {...fadeUp}
          transition={{ duration: 0.35, delay: 0.05 }}
          className="glass-hero flex flex-col items-center gap-4 p-7 text-center"
        >
          <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-primary)]">
            {nextGroup.length > 1 ? 'Próximos cumpleaños' : 'Próximo cumpleaños'}
          </span>

          {/* Overlapping avatars, one per person sharing the date. A single
              large emoji only ever had room for one identity; the ring in the
              page colour keeps the overlap readable. */}
          <div className="flex items-center">
            {nextGroup.slice(0, MAX_STACK).map(({ person }, i) => (
              <Link
                key={person.id}
                to={`/people/${person.id}`}
                aria-label={person.name}
                style={i === 0 ? undefined : { marginLeft: '-0.75rem' }}
                className="rounded-full ring-2 ring-[rgb(26_10_46)]
                           transition-transform duration-150 ease active:scale-95"
              >
                <Avatar
                  src={person.photo_url}
                  name={person.name}
                  emoji={person.emoji || FALLBACK_EMOJI}
                  className="h-12 w-12 text-2xl"
                />
              </Link>
            ))}
            {nextGroup.length > MAX_STACK && (
              <span className="ml-3 text-sm font-bold text-[var(--color-primary)] tabular-nums">
                +{nextGroup.length - MAX_STACK}
              </span>
            )}
          </div>

          <h2 className="text-[clamp(1.25rem,4vw,1.75rem)] font-bold tracking-[-0.03em] text-[var(--color-ink)]">
            {joinNames(nextGroup.map((b) => b.person.name))}
          </h2>

          <p className="text-sm text-[var(--color-muted)]">
            {formatBirthday(next.person.birth_month, next.person.birth_day)}
          </p>

          <div className="flex flex-col items-center">
            <span className="text-[clamp(3rem,8vw,4.5rem)] font-extrabold leading-none tracking-[-0.04em] text-[var(--color-ink)] tabular-nums">
              {next.daysUntil}
            </span>
            <span className="mt-1 text-sm uppercase tracking-[0.12em] text-[var(--color-muted)]">
              {next.daysUntil === 1 ? 'día' : 'días'}
            </span>
          </div>

          <div
            className="h-1.5 w-full max-w-[280px] overflow-hidden rounded-full bg-[var(--color-glass-hover)]"
            role="progressbar"
            aria-valuenow={Math.round(heroProgress)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full transition-[width] duration-500 ease
                         bg-[linear-gradient(90deg,var(--color-primary),var(--color-secondary))]"
              style={{ width: `${heroProgress}%` }}
            />
          </div>
        </motion.section>
      )}

      {/* Quick actions */}
      <motion.div
        {...fadeUp}
        transition={{ duration: 0.35, delay: 0.1 }}
        className="grid grid-cols-2 gap-3"
      >
        <Link
          to="/people/new"
          className="glass-card flex items-center justify-center gap-2 p-4
                     transition-transform duration-150 ease active:scale-95"
        >
          <Plus className="h-5 w-5 text-[var(--color-primary)]" aria-hidden />
          <span className="text-sm font-semibold text-[var(--color-ink)]">Agregar persona</span>
        </Link>
        <Link
          to="/groups/new"
          className="glass-card flex items-center justify-center gap-2 p-4
                     transition-transform duration-150 ease active:scale-95"
        >
          <Users className="h-5 w-5 text-[var(--color-secondary)]" aria-hidden />
          <span className="text-sm font-semibold text-[var(--color-ink)]">Crear grupo</span>
        </Link>
      </motion.div>

      {/* Upcoming */}
      <motion.section
        {...fadeUp}
        transition={{ duration: 0.35, delay: 0.15 }}
        className="glass-card overflow-hidden"
      >
        <header className="flex items-center justify-between gap-3 px-5 pt-5">
          <h2 className="label-micro">Próximos cumpleaños</h2>
          {!isEmpty && (
            <Link
              to="/calendar"
              className="flex items-center gap-0.5 text-xs font-semibold text-[var(--color-primary)]"
            >
              Ver todos <ChevronRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          )}
        </header>

        {!isEmpty && (
          <p className="px-5 pt-1 text-xs text-[var(--color-muted)] tabular-nums">
            {people.length} {people.length === 1 ? 'persona' : 'personas'}
            {upcoming.length > 0 && ` Â· ${upcoming.length} en 30 días`}
          </p>
        )}

        <div className="px-5 pb-2 pt-2">
          {isEmpty ? (
            <EmptyState
              illustration="people"
              title="No hay personas aún"
              description="Agregá tu primer cumpleaños para empezar a recibir recordatorios."
              action={{ label: 'Agregar persona', onClick: () => navigateTo('/people/new') }}
            />
          ) : upcoming.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--color-muted)]">
              No hay cumpleaños en los próximos 30 días
            </p>
          ) : (
            <ul>
              {upcoming.map(({ person, daysUntil }) => (
                <li key={person.id}>
                  <Link
                    to={`/people/${person.id}`}
                    className="flex items-center gap-3 border-b border-[var(--color-glass)]
                               py-3 transition-colors last:border-b-0 hover:bg-[var(--color-glass-hover)]"
                  >
                    <Avatar
                      src={person.photo_url}
                      name={person.name}
                      emoji={person.emoji || FALLBACK_EMOJI}
                      className="w-8 h-8 text-sm"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-base font-semibold text-[var(--color-ink)]">
                        {person.name}
                      </span>
                      <span className="block text-[13px] text-[var(--color-muted)]">
                        {formatBirthday(person.birth_month, person.birth_day)}
                      </span>
                    </span>
                    <span className="w-20 shrink-0 text-right text-[13px] font-semibold tabular-nums text-[var(--color-primary)]">
                      {daysUntil === 0
                        ? '¡Hoy!'
                        : `en ${daysUntil} ${daysUntil === 1 ? 'día' : 'días'}`}
                    </span>
                    {person.whatsapp && (
                      <a
                        href={whatsappUrl(person)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        aria-label={`Saludar a ${person.name} por WhatsApp`}
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-[var(--radius-chip)]
                                   text-[var(--color-success)] transition-colors hover:bg-[var(--color-glass-hover)]"
                      >
                        <MessageSquare className="h-4 w-4" aria-hidden />
                      </a>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </motion.section>
    </div>
  );
}

/** EmptyState takes an onClick, not an href. */
function navigateTo(path: string) {
  window.location.assign(path);
}
