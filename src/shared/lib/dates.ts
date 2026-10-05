import { Person } from '@/integrations/supabase/types';

const MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export function formatBirthday(month: number, day: number): string {
  return `${day} de ${MONTHS[month - 1]}`;
}

/**
 * Whole days from today until this person's next birthday. 0 means today.
 *
 * The comparison is done at midnight on both sides. The previous version built
 * `new Date(year, month - 1, day)` — midnight — and compared it against `new
 * Date()`, which carries the current time of day. Midnight-today is therefore
 * always *before* now, so the comparison always rolled the result forward a
 * full year: a birthday on the current date returned 365, never 0. That made
 * `daysUntil === 0` unreachable, so the "today" banner never rendered at all
 * except in the exact millisecond of midnight.
 *
 * With both sides truncated to midnight the difference is a whole number of
 * days, so `Math.round` is exact and no `ceil` fudge is needed. This is also
 * why the result does not shift depending on what time the user happens to open
 * the app.
 */
export function daysUntilNextBirthday(person: { birth_month: number; birth_day: number }): number {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  let nextBirthday = new Date(today.getFullYear(), person.birth_month - 1, person.birth_day);

  if (nextBirthday < today) {
    nextBirthday = new Date(today.getFullYear() + 1, person.birth_month - 1, person.birth_day);
  }

  return Math.round((nextBirthday.getTime() - today.getTime()) / 86_400_000);
}

export function getAge(person: {
  birth_year?: number | null;
  birth_month: number;
  birth_day: number;
}): number | null {
  if (!person.birth_year) return null;
  const today = new Date();
  let age = today.getFullYear() - person.birth_year;
  const hasHadBirthday =
    today.getMonth() > person.birth_month - 1 ||
    (today.getMonth() === person.birth_month - 1 && today.getDate() >= person.birth_day);
  if (!hasHadBirthday) age--;
  return age;
}

export interface UpcomingBirthday<T extends { birth_month: number; birth_day: number }> {
  person: T;
  daysUntil: number;
}

export function getUpcomingBirthdays<T extends { birth_month: number; birth_day: number }>(
  people: T[],
  days = 7
): UpcomingBirthday<T>[] {
  const today = new Date();
  const results: UpcomingBirthday<T>[] = [];

  for (const person of people) {
    const daysUntil = daysUntilNextBirthday(person);
    if (daysUntil >= 0 && daysUntil <= days) {
      results.push({ person, daysUntil });
    }
  }

  return results.sort((a, b) => a.daysUntil - b.daysUntil);
}

