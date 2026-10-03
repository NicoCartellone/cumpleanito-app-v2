import { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Calendar, Users, Search, Gift } from 'lucide-react';
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  addMonths,
  subMonths,
  isSameMonth,
  isToday,
  isSameDay,
} from 'date-fns';
import { es } from 'date-fns/locale';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { usePeopleStore } from '@/features/people/store/peopleStore';
import { useGroupsStore } from '@/features/groups/store/groupsStore';
import { getUpcomingBirthdays, formatBirthday, daysUntilNextBirthday } from '@/shared/lib/dates';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { listVariants, listItemVariants, fadeInUp } from '@/shared/lib/animations';

export default function CalendarPage() {
  const { people, fetchPeople } = usePeopleStore();
  const { groups, fetchGroups } = useGroupsStore();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [filterGroup, setFilterGroup] = useState<string>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchPeople();
    fetchGroups();
  }, [fetchPeople, fetchGroups]);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const firstDayIndex = monthStart.getDay();
  const paddedDays = [...Array(firstDayIndex).fill(null), ...days];

  const filteredPeople = people.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
    const matchesGroup = filterGroup === 'all' || p.groups?.some((g: any) => g.id === filterGroup);
    return matchesSearch && matchesGroup;
  });

  const birthdaysByDay = useMemo(() => {
    const map: Record<string, typeof filteredPeople> = {};
    for (const person of filteredPeople) {
      const key = `${person.birth_month}-${person.birth_day}`;
      if (!map[key]) map[key] = [];
      map[key].push(person);
    }
    return map;
  }, [filteredPeople]);

  const getDayBirthdays = (date: Date) => {
    const key = `${date.getMonth() + 1}-${date.getDate()}`;
    return birthdaysByDay[key] || [];
  };

  const today = new Date();

  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));
  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const goToToday = () => setCurrentMonth(new Date());

  return (
    <div className="p-4 sm:p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="space-y-6"
      >
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="flex items-center justify-between mb-6"
        >
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Calendario</h1>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
          className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4 mb-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={prevMonth}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </motion.button>
              <motion.h2
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, delay: 0.1 }}
                className="text-xl font-semibold text-gray-900 dark:text-white capitalize"
              >
                {format(currentMonth, 'MMMM yyyy', { locale: es })}
              </motion.h2>
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={nextMonth}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={goToToday}
                className="ml-2 px-3 py-1 text-sm text-purple-600 hover:text-purple-700 font-medium"
              >
                Hoy
              </motion.button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, delay: 0.2 }}
                className="relative flex-1"
              >
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Buscar persona..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
                />
              </motion.div>
              <motion.select
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, delay: 0.25 }}
                value={filterGroup}
                onChange={(e) => setFilterGroup(e.target.value)}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
              >
                <option value="all">Todos los grupos</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.emoji || '📁'} {g.name}
                  </option>
                ))}
              </motion.select>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="grid grid-cols-7 border-b border-gray-200 dark:border-gray-700"
          >
            {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map((day, i) => (
              <motion.div
                key={day}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: i * 0.03 }}
                className="py-3 text-center text-sm font-medium text-gray-500 dark:text-gray-400"
              >
                {day}
              </motion.div>
            ))}
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.15 }}
            className="grid grid-cols-7"
          >
            {paddedDays.map((day, index) => {
              if (!day) {
                return <div key={index} className="aspect-square" />;
              }

              const dayBirthdays = getDayBirthdays(day);
              const isCurrentMonth = isSameMonth(day, currentMonth);
              const isTodayDay = isToday(day);
              const isSelected = selectedDay && isSameDay(day, selectedDay);

              return (
                <motion.button
                  key={day.toISOString()}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.2, delay: index * 0.01 }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setSelectedDay(day)}
                  className={`aspect-square relative p-1 transition-colors ${
                    !isCurrentMonth ? 'text-gray-400 dark:text-gray-600' : ''
                  } ${isTodayDay ? 'bg-purple-50 dark:bg-purple-900/20' : ''} ${isSelected ? 'ring-2 ring-purple-500' : ''}`}
                  disabled={dayBirthdays.length === 0}
                >
                  <motion.span
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: 0.05 }}
                    className={`text-sm font-medium ${isTodayDay ? 'text-purple-600 dark:text-purple-400' : 'text-gray-900 dark:text-white'}`}
                  >
                    {day.getDate()}
                  </motion.span>
                  {dayBirthdays.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: 0.1 }}
                      className="absolute bottom-1 left-1/2 -translate-x-1/2 flex gap-0.5"
                    >
                      {dayBirthdays.slice(0, 3).map((p, i) => (
                        <motion.span
                          key={p.id}
                          initial={{ opacity: 0, scale: 0 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{
                            type: 'spring',
                            stiffness: 300,
                            damping: 20,
                            delay: i * 0.05,
                          }}
                          className={`w-1.5 h-1.5 rounded-full ${i === 2 && dayBirthdays.length > 3 ? 'bg-gray-400' : 'bg-purple-500'}`}
                        />
                      ))}
                      {dayBirthdays.length > 3 && (
                        <motion.span
                          initial={{ opacity: 0, scale: 0 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.15 }}
                          className="text-[8px] text-white bg-gray-600 px-1 rounded"
                        >
                          +{dayBirthdays.length - 3}
                        </motion.span>
                      )}
                    </motion.div>
                  )}
                </motion.button>
              );
            })}
          </motion.div>
        </motion.div>

        {selectedDay && getDayBirthdays(selectedDay).length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="mt-6 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4"
          >
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Cumpleaños el {format(selectedDay, 'd MMMM', { locale: es })}
            </h3>
            <motion.div variants={listVariants} className="space-y-2">
              {getDayBirthdays(selectedDay).map((person) => (
                <motion.div key={person.id} variants={listItemVariants}>
                  <Link
                    to={`/people/${person.id}`}
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                  >
                    <motion.div
                      whileHover={{ scale: 1.1 }}
                      className="w-10 h-10 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center"
                    >
                      {person.photo_url ? (
                        <img
                          src={person.photo_url}
                          alt={person.name}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      ) : (
                        <span className="text-xl">{person.emoji || '🎂'}</span>
                      )}
                    </motion.div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 dark:text-white">{person.name}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {daysUntilNextBirthday(person)} día
                        {daysUntilNextBirthday(person) !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="mt-6 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4"
        >
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Gift className="w-5 h-5" />
            Próximos este mes
          </h3>
          {getUpcomingBirthdays(filteredPeople, 30).length > 0 ? (
            <motion.div variants={listVariants} className="space-y-2">
              {getUpcomingBirthdays(filteredPeople, 30)
                .slice(0, 10)
                .map((item) => (
                  <motion.div key={item.person.id} variants={listItemVariants}>
                    <Link
                      to={`/people/${item.person.id}`}
                      className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                    >
                      <motion.div
                        whileHover={{ scale: 1.1 }}
                        className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center text-sm"
                      >
                        {item.person.emoji || '🎂'}
                      </motion.div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 dark:text-white truncate">
                          {item.person.name}
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {formatBirthday(item.person.birth_month, item.person.birth_day)} •{' '}
                          {item.daysUntil} día{item.daysUntil !== 1 ? 's' : ''}
                        </p>
                      </div>
                    </Link>
                  </motion.div>
                ))}
            </motion.div>
          ) : (
            <EmptyState
              illustration="gifts"
              title="No hay cumpleaños próximos"
              description="Agregá personas para ver sus cumpleaños próximos."
            />
          )}
        </motion.div>
      </motion.div>
    </div>
  );
}

const paddedDays = (() => {
  const monthStart = startOfMonth(new Date());
  const monthEnd = endOfMonth(new Date());
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const firstDayIndex = monthStart.getDay();
  return [...Array(firstDayIndex).fill(null), ...days];
})();
