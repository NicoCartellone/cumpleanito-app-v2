import { useEffect } from 'react'
import { Link, motion } from 'react-router-dom'
import { Plus, Calendar, Users, Gift, ChevronRight, MessageSquare, ExternalLink } from 'lucide-react'
import { usePeopleStore } from '@/features/people/store/peopleStore'
import { useGroupsStore } from '@/features/groups/store/groupsStore'
import { formatBirthday, daysUntilNextBirthday, getUpcomingBirthdays } from '@/shared/lib/dates'
import { toast } from '@/shared/components/ui/Toast'
import { whatsappUrl } from '@/shared/lib/utils'
import { EmptyState } from '@/shared/components/ui/EmptyState'
import { listVariants, listItemVariants, fadeInUp, cardHover, staggerContainer, staggerItem } from '@/shared/lib/animations'

export default function DashboardPage() {
  const { people, fetchPeople, loading: peopleLoading } = usePeopleStore()
  const { groups, fetchGroups } = useGroupsStore()

  useEffect(() => {
    fetchPeople()
    fetchGroups()
  }, [fetchPeople, fetchGroups])

  const today = people.filter((p) => daysUntilNextBirthday(p) === 0)
  const upcoming = getUpcomingBirthdays(people, 7)
  const thisWeekCount = upcoming.length

  if (peopleLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="h-12 w-12 border-4 border-purple-600 border-t-transparent rounded-full"
        />
      </div>
    )
  }

  const emptyState = people.length === 0

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="space-y-6"
      >
        {/* Today Section */}
        {today.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="bg-gradient-to-r from-pink-50 to-purple-50 dark:from-pink-900/20 dark:to-purple-900/20 border border-pink-200 dark:border-pink-800 rounded-xl p-4 sm:p-6"
          >
            <div className="flex items-center gap-3 mb-4">
              <motion.span
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="text-3xl"
              >
                🎂
              </motion.span>
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  ¡Hoy cumple{today.length > 1 ? 'n' : ''} {today.map((p) => p.name).join(', ')}!
                </h2>
                <p className="text-gray-600 dark:text-gray-400">No te olvides de saludar 🎉</p>
              </div>
            </div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, staggerChildren: 0.1 }}
              className="flex flex-wrap gap-2"
            >
              {today.map((person) => (
                <motion.div
                  key={person.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-gray-800 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <Link to={`/people/${person.id}`} className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4" />
                    Saludar a {person.name}
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>
        )}

        {/* Stats Row */}
        <motion.div
          variants={staggerContainer}
          className="grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          <motion.div
            variants={staggerItem}
            {...cardHover}
            className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4"
          >
            <Link to="/people">
              <div className="flex items-center gap-3">
                <motion.div
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  transition={{ duration: 0.2 }}
                  className="w-12 h-12 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center"
                >
                  <Users className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                </motion.div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Personas</p>
                  <motion.p
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="text-2xl font-bold text-gray-900 dark:text-white"
                  >
                    {people.length}
                  </motion.p>
                </div>
              </div>
            </Link>
          </motion.div>
          <motion.div
            variants={staggerItem}
            {...cardHover}
            className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4"
          >
            <Link to="/calendar">
              <div className="flex items-center gap-3">
                <motion.div
                  whileHover={{ scale: 1.1, rotate: -5 }}
                  transition={{ duration: 0.2 }}
                  className="w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center"
                >
                  <Calendar className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </motion.div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Próximos 7 días</p>
                  <motion.p
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="text-2xl font-bold text-gray-900 dark:text-white"
                  >
                    {upcoming.length}
                  </motion.p>
                </div>
              </div>
            </Link>
          </motion.div>
          <motion.div
            variants={staggerItem}
            {...cardHover}
            className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4"
          >
            <Link to="/groups">
              <div className="flex items-center gap-3">
                <motion.div
                  whileHover={{ scale: 1.1, rotate: -5 }}
                  transition={{ duration: 0.2 }}
                  className="w-12 h-12 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center"
                >
                  <Gift className="w-6 h-6 text-green-600 dark:text-green-400" />
                </motion.div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Cumples esta semana</p>
                  <motion.p
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="text-2xl font-bold text-gray-900 dark:text-white"
                  >
                    {thisWeekCount}
                  </motion.p>
                </div>
              </div>
            </Link>
          </motion.div>
        </motion.div>

        {/* Upcoming Birthdays */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700"
        >
          <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="font-semibold text-gray-900 dark:text-white">Próximos cumpleaños</h2>
            <Link to="/calendar" className="text-sm text-purple-600 hover:text-purple-500 font-medium flex items-center gap-1">
              Ver todos <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {emptyState ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.2 }}
              className="text-center py-12"
            >
              <EmptyState
                illustration="people"
                title="No hay personas aún"
                description="Agregá tu primer cumpleaños para empezar a recibir recordatorios."
                action={{ label: 'Agregar persona', onClick: () => window.location.href = '/people/new' }}
              />
            </motion.div>
          ) : upcoming.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-8 text-gray-500 dark:text-gray-400"
            >
              No hay cumpleaños en los próximos 7 días
            </motion.div>
          ) : (
            <motion.div
              variants={listVariants}
              className="divide-y divide-gray-200 dark:divide-gray-700"
            >
              {upcoming.map((item) => {
                const person = item.person
                const daysUntil = item.daysUntil
                return (
                  <motion.div key={person.id} variants={listItemVariants}>
                    <Link
                      to={`/people/${person.id}`}
                      className="flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                      whileHover={{ x: 4 }}
                    >
                      <div className="flex items-center gap-4">
                        <motion.div
                          whileHover={{ scale: 1.1, rotate: 3 }}
                          transition={{ duration: 0.2 }}
                          className="w-12 h-12 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center text-xl"
                        >
                          {person.photo_url ? (
                            <img src={person.photo_url} alt={person.name} className="w-12 h-12 rounded-full object-cover" />
                          ) : (
                            <span className="text-2xl">{person.emoji || '🎂'}</span>
                          )}
                        </motion.div>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{person.name}</p>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {formatBirthday(person.birth_month, person.birth_day)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <motion.span
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className={`font-medium ${daysUntil === 0 ? 'text-pink-600' : 'text-gray-900 dark:text-white'}`}
                        >
                          {daysUntil === 0 ? '¡Hoy!' : `En ${daysUntil} día${daysUntil !== 1 ? 's' : ''}`}
                        </motion.span>
                        {person.whatsapp && (
                          <a
                            href={whatsappUrl(person)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="p-2 text-green-600 hover:text-green-500 transition-colors"
                            aria-label={`Saludar a ${person.name} por WhatsApp`}
                            whileHover={{ scale: 1.15 }}
                            whileTap={{ scale: 0.9 }}
                          >
                            <MessageSquare className="w-5 h-5" />
                          </a>
                        )}
                        <ChevronRight className="w-4 h-4 text-gray-400" />
                      </div>
                    </Link>
)
                )
              })}
            </motion.div>
        </motion.div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          <motion.div
            variants={staggerItem}
            {...cardHover}
            className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4 flex items-center gap-3"
          >
            <Link to="/people/new">
              <motion.div
                whileHover={{ scale: 1.1, rotate: 10 }}
                transition={{ duration: 0.2 }}
                className="w-12 h-12 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center"
              >
                <Plus className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </motion.div>
              <div>
                <p className="font-medium text-gray-900 dark:text-white">Agregar persona</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Nuevo cumpleaños</p>
              </div>
            </Link>
          </motion.div>
          <motion.div
            variants={staggerItem}
            {...cardHover}
            className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4 flex items-center gap-3"
          >
            <Link to="/groups/new">
              <motion.div
                whileHover={{ scale: 1.1, rotate: -10 }}
                transition={{ duration: 0.2 }}
                className="w-12 h-12 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center"
              >
                <Users className="w-6 h-6 text-green-600 dark:text-green-400" />
              </motion.div>
              <div>
                <p className="font-medium text-gray-900 dark:text-white">Crear grupo</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Organizar contactos</p>
              </div>
            </Link>
          </motion.div>
        </motion.div>
      </motion.div>
    </div>
  )
}