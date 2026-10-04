import { useState, useEffect, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Search,
  Gift,
  Users,
} from 'lucide-react';
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  addMonths,
  subMonths,
  isToday,
  isSameDay,
} from 'date-fns';
import { es } from 'date-fns/locale';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { usePeopleStore } from '@/features/people/store/peopleStore';
import { useGroupsStore } from '@/features/groups/store/groupsStore';
import {
  getUpcomingBirthdays,
  formatBirthday,
  daysUntilNextBirthday,
} from '@/shared/lib/dates';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import Avatar from '@/shared/components/ui/Avatar';

const FALLBACK_EMOJI = '🎂';
/** Monday-first, matching es-AR. */
const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const MONTH_LABELS = Array.from({ length: 12 }, (_, i) =>
  format(new Date(2024, i, 1), 'MMMM', { locale: es })
);
/** Rows shown per month in the year grid before collapsing into "+N". */
const YEAR_ROWS = 5;

type View = 'month' | 'year';

export default function CalendarPage() {
  const { people, fetchPeople } = usePeopleStore();
  const { groups, fetchGroups } = useGroupsStore();
  const [view, setView] = useState<View>('month');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [filterGroup, setFilterGroup] = useState<string>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchPeople();
    fetchGroups();
  }, [fetchPeople, fetchGroups]);

  const filteredPeople = useMemo(
    () =>
      people.filter((p) => {
        const matchesSearch = p.name
          .toLowerCase()
          .includes(search.trim().toLowerCase());
        const matchesGroup =
          filterGroup === 'all' ||
          p.groups?.some((g: { id: string }) => g.id === filterGroup);
        return matchesSearch && matchesGroup;
      }),
    [people, search, filterGroup]
  );

  const birthdaysByDay = useMemo(() => {
    const map: Record<string, typeof filteredPeople> = {};
    for (const person of filteredPeople) {
      const key = `${person.birth_month}-${person.birth_day}`;
      (map[key] ??= []).push(person);
    }
    return map;
  }, [filteredPeople]);

  /**
   * Buckets for the year grid, sorted by day.
   *
   * The reference app did not sort — birthdays appeared in whatever order the
   * query returned, so a month with several birthdays was usually out of
   * chronological order. Month names come from date-fns; the reference app
   * hardcoded the same 12 names in three separate arrays across two files.
   */
  const monthBuckets = useMemo(() => {
    const buckets: (typeof filteredPeople)[] = Array.from(
      { length: 12 },
      () => []
    );
    for (const p of filteredPeople) {
      if (p.birth_month >= 1 && p.birth_month <= 12) {
        buckets[p.birth_month - 1].push(p);
      }
    }
    return buckets.map((list) => [...list].sort((a, b) => a.birth_day - b.birth_day));
  }, [filteredPeople]);

  const upcomingThisMonth = useMemo(
    () => getUpcomingBirthdays(filteredPeople, 30),
    [filteredPeople]
  );

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);

  /**
   * Monday-first offset. getDay() is 0 for Sunday, so shifting by 6 maps
   * Sunday to index 6 and Monday to index 0.
   */
  const leadingBlanks = (monthStart.getDay() + 6) % 7;
  const paddedDays = [
    ...Array(leadingBlanks).fill(null),
    ...eachDayOfInterval({ start: monthStart, end: monthEnd }),
  ];

  const getDayBirthdays = (date: Date) =>
    birthdaysByDay[`${date.getMonth() + 1}-${date.getDate()}`] ?? [];

  const currentMonthIndex = new Date().getMonth();

  const openMonth = (index: number) => {
    setCurrentMonth(new Date(new Date().getFullYear(), index, 1));
    setSelectedDay(null);
    setView('month');
  };

  return (
    <div className="shell flex flex-col gap-5 pb-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-[-0.02em] text-[var(--color-ink)]">
          Calendario
        </h1>

        {/* Mes / Año */}
        <div
          role="tablist"
          aria-label="Vista del calendario"
          className="flex gap-1 rounded-[var(--radius-nav)] bg-[var(--color-glass)]
                     p-1 border border-[var(--color-glass-border)]"
        >
          {(
            [
              ['month', 'Mes'],
              ['year', 'Año'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              role="tab"
              aria-selected={view === key}
              onClick={() => setView(key)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold
                          transition-colors duration-150 ${
                            view === key
                              ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)]'
                              : 'text-white/65 hover:text-[var(--color-ink)]'
                          }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Filters — shared by both views, so switching view keeps them */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2
                       text-[var(--color-muted)]"
            aria-hidden
          />
          <input
            type="text"
            placeholder="Buscar persona..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Buscar persona por nombre"
            className="w-full rounded-[var(--radius-field)] border border-[var(--color-glass-border-strong)]
                       bg-[var(--color-glass)] py-2.5 pl-9 pr-3 text-base
                       text-[var(--color-ink)] outline-none
                       placeholder:text-white/30"
          />
        </div>
        <div className="relative">
          <select
            value={filterGroup}
            onChange={(e) => setFilterGroup(e.target.value)}
            aria-label="Filtrar por grupo"
            className="w-full appearance-none rounded-[var(--radius-field)]
                       border border-[var(--color-glass-border-strong)]
                       bg-[var(--color-glass)] py-2.5 pl-9 pr-8 text-base
                       text-[var(--color-ink)] outline-none sm:w-auto"
          >
            <option value="all">Todos los grupos</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.emoji || '📁'} {g.name}
              </option>
            ))}
          </select>
          <Users
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2
                       text-[var(--color-muted)]"
            aria-hidden
          />
        </div>
      </div>

      {view === 'month' ? (
        <>
          {/* Month navigation */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                aria-label="Mes anterior"
                className="grid h-9 w-9 place-items-center rounded-[var(--radius-chip)]
                           text-[var(--color-muted)] transition-colors
                           hover:bg-[var(--color-glass-hover)] hover:text-[var(--color-ink)]"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <h2 className="min-w-[9rem] text-center text-lg font-bold capitalize text-[var(--color-ink)]">
                {format(currentMonth, 'MMMM yyyy', { locale: es })}
              </h2>
              <button
                onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                aria-label="Mes siguiente"
                className="grid h-9 w-9 place-items-center rounded-[var(--radius-chip)]
                           text-[var(--color-muted)] transition-colors
                           hover:bg-[var(--color-glass-hover)] hover:text-[var(--color-ink)]"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
            <button
              onClick={() => {
                setCurrentMonth(new Date());
                setSelectedDay(null);
              }}
              className="rounded-[var(--radius-chip)] bg-[var(--color-glass-hover)]
                         px-3 py-1.5 text-xs font-semibold text-[var(--color-primary)]
                         transition-colors hover:bg-[var(--color-glass-active)]"
            >
              Hoy
            </button>
          </div>

          {/* Grid */}
          <div className="glass-card overflow-hidden">
            <div className="grid grid-cols-7 border-b border-[var(--color-glass-border)]">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="py-3 text-center text-xs font-semibold text-[var(--color-muted)]"
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7">
              {paddedDays.map((day, index) => {
                if (!day) return <div key={`pad-${index}`} />;

                const dayBirthdays = getDayBirthdays(day);
                const isSelected = selectedDay && isSameDay(day, selectedDay);

                return (
                  <button
                    key={day.toISOString()}
                    onClick={() => setSelectedDay(day)}
                    disabled={dayBirthdays.length === 0}
                    aria-label={
                      dayBirthdays.length > 0
                        ? `${day.getDate()}, ${dayBirthdays.length} cumpleaños`
                        : `${day.getDate()}, sin cumpleaños`
                    }
                    className={`relative flex aspect-square flex-col items-center
                                justify-start gap-1 p-1.5 pt-2 transition-colors
                                disabled:cursor-default
                                ${
                                  isSelected
                                    ? 'bg-[var(--color-primary-light)]'
                                    : dayBirthdays.length > 0
                                      ? 'hover:bg-[var(--color-glass-hover)]'
                                      : ''
                                }`}
                  >
                    <span
                      className={`text-sm font-semibold tabular-nums ${
                        isToday(day)
                          ? 'text-[var(--color-primary)]'
                          : 'text-[var(--color-ink)]'
                      }`}
                    >
                      {day.getDate()}
                    </span>

                    {dayBirthdays.length > 0 && (
                      /* Emoji rather than a coloured dot. A dot says only that
                         *something* is here; the emoji says who, which is the
                         whole point of a glanceable calendar. Emoji is also free
                         — photo thumbnails here would mean up to 42 image
                         requests per month view. */
                      <span className="mt-auto mb-1 flex flex-wrap items-center justify-center gap-x-0.5 gap-y-0.5 leading-none">
                        {dayBirthdays.slice(0, 2).map((p) => (
                          <span key={p.id} className="text-[15px]" aria-hidden>
                            {p.emoji || FALLBACK_EMOJI}
                          </span>
                        ))}
                        {dayBirthdays.length > 2 && (
                          <span className="text-[10px] font-bold text-[var(--color-primary)] tabular-nums">
                            +{dayBirthdays.length - 2}
                          </span>
                        )}
                      </span>
                    )}

                    {isToday(day) && (
                      <span
                        className="absolute inset-x-1.5 bottom-0.5 h-0.5 rounded-full
                                   bg-[var(--color-primary)]"
                        aria-hidden
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected day */}
          {selectedDay && getDayBirthdays(selectedDay).length > 0 && (
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="glass-card p-5"
            >
              <h3 className="label-micro mb-3 flex items-center gap-2">
                <Calendar className="h-4 w-4" aria-hidden />
                {format(selectedDay, "d 'de' MMMM", { locale: es })}
              </h3>
              <ul>
                {getDayBirthdays(selectedDay).map((person) => (
                  <li key={person.id}>
                    <Link
                      to={`/people/${person.id}`}
                      className="flex items-center gap-3 rounded-[var(--radius-field)]
                                 px-2 py-2 transition-colors hover:bg-[var(--color-glass-hover)]"
                    >
                      <Avatar
                        src={person.photo_url}
                        name={person.name}
                        emoji={person.emoji || FALLBACK_EMOJI}
                        className="h-10 w-10 text-xl"
                      />
                      <span className="min-w-0 flex-1 truncate font-semibold text-[var(--color-ink)]">
                        {person.name}
                      </span>
                      <span className="shrink-0 text-xs font-semibold text-[var(--color-primary)] tabular-nums">
                        {daysUntilNextBirthday(person) === 0
                          ? '¡Hoy!'
                          : `en ${daysUntilNextBirthday(person)} d`}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </motion.section>
          )}
        </>
      ) : (
        /* Year view: the reference app's twelve month cards, with sorting,
           overflow capping and a tap-through to the month view added. */
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {monthBuckets.map((list, index) => {
            const isCurrent = index === currentMonthIndex;
            const overflow = list.length - YEAR_ROWS;

            return (
              <button
                key={MONTH_LABELS[index]}
                onClick={() => openMonth(index)}
                className={`flex flex-col gap-2 rounded-[var(--radius-panel)] p-3 text-left
                            transition-colors duration-150
                            ${
                              isCurrent
                                ? 'border border-[rgb(244_114_182/0.35)] bg-[rgb(244_114_182/0.06)]'
                                : 'border border-[var(--color-glass-border)] bg-[var(--color-glass)]'
                            }
                            ${list.length === 0 ? 'opacity-45' : ''}
                            hover:border-[var(--color-glass-border-strong)]`}
              >
                <h3 className="text-sm font-bold tracking-[0.02em] text-[var(--color-ink)]">
                  {MONTH_LABELS[index]}
                  {isCurrent && (
                    <span className="ml-1.5 text-[11px] font-normal text-[var(--color-primary)]">
                      · ahora
                    </span>
                  )}
                </h3>

                {list.length === 0 ? (
                  <span className="text-xs italic text-[var(--color-muted)]">—</span>
                ) : (
                  <ul className="flex flex-col gap-1.5">
                    {list.slice(0, YEAR_ROWS).map((person) => (
                      <li
                        key={person.id}
                        className="flex items-center gap-1.5 text-[13px] leading-tight"
                      >
                        <span className="shrink-0 text-base" aria-hidden>
                          {person.emoji || FALLBACK_EMOJI}
                        </span>
                        <span className="min-w-0 flex-1 truncate font-medium text-[var(--color-body)]">
                          {person.name}
                        </span>
                        <span className="shrink-0 text-xs text-[var(--color-muted)] tabular-nums">
                          {person.birth_day}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                {overflow > 0 && (
                  <span className="mt-auto text-[11px] font-semibold text-[var(--color-primary)]">
                    +{overflow} más
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Upcoming — applies to both views */}
      <section className="glass-card p-5">
        <h3 className="label-micro mb-3 flex items-center gap-2">
          <Gift className="h-4 w-4" aria-hidden />
          Próximos 30 días
        </h3>
        {upcomingThisMonth.length > 0 ? (
          <ul>
            {upcomingThisMonth.slice(0, 10).map(({ person, daysUntil }) => (
              <li key={person.id}>
                <Link
                  to={`/people/${person.id}`}
                  className="flex items-center gap-3 rounded-[var(--radius-field)] px-2 py-2
                             transition-colors hover:bg-[var(--color-glass-hover)]"
                >
                  <Avatar
                    src={person.photo_url}
                    name={person.name}
                    emoji={person.emoji || FALLBACK_EMOJI}
                    className="h-9 w-9 text-lg"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-[var(--color-ink)]">
                      {person.name}
                    </span>
                    <span className="block text-xs text-[var(--color-muted)]">
                      {formatBirthday(person.birth_month, person.birth_day)}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-[var(--color-primary)] tabular-nums">
                    {daysUntil === 0 ? '¡Hoy!' : `en ${daysUntil} d`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            illustration="gifts"
            title="No hay cumpleaños próximos"
            description="Agregá personas para ver sus cumpleaños próximos."
          />
        )}
      </section>
    </div>
  );
}