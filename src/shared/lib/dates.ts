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

export function daysUntilNextBirthday(person: { birth_month: number; birth_day: number }): number {
  const today = new Date();
  const thisYear = today.getFullYear();

  let nextBirthday = new Date(thisYear, person.birth_month - 1, person.birth_day);

  if (nextBirthday < today) {
    nextBirthday = new Date(thisYear + 1, person.birth_month - 1, person.birth_day);
  }

  const diffTime = nextBirthday.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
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
