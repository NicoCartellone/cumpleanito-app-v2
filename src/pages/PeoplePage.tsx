import { Plus, Users, Search, Filter, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { usePeopleStore } from '@/features/people/store/peopleStore';
import { formatBirthday, daysUntilNextBirthday } from '@/shared/lib/dates';
import { toast } from '@/shared/components/ui/Toast';
import { EmptyPeople, PersonCardSkeleton, ListSkeleton } from '@/shared/components';
import { listVariants, listItemVariants } from '@/shared/lib/animations';

export default function PeoplePage() {
  const { people, search, setSearch, filterGroup, setFilterGroup, deletePerson, loading } =
    usePeopleStore();
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);

  const filteredPeople = people.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
    const matchesGroup =
      selectedGroups.length === 0 ||
      p.groups?.some((g: { id: string }) => selectedGroups.includes(g.id));
    return matchesSearch && matchesGroup;
  });

  const handleDelete = async (id: string) => {
    if (confirm('¿Eliminar esta persona?')) {
      await deletePerson(id);
      toast.success('Persona eliminada');
    }
  };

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
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Personas</h1>
          <Link
            to="/people/new"
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            Agregar
          </Link>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
          className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4 mb-6"
        >
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Buscar por nombre..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="text-gray-400 w-5 h-5" />
              <select
                value={selectedGroups.join(',')}
                onChange={(e) => setSelectedGroups(e.target.value ? [e.target.value] : [])}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
                multiple
              >
                <option value="">Todos los grupos</option>
              </select>
            </div>
          </div>
        </motion.div>

        {loading ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
            <ListSkeleton count={5} ItemSkeleton={PersonCardSkeleton} />
          </motion.div>
        ) : filteredPeople.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
          >
            <EmptyPeople onAdd={() => (window.location.href = '/people/new')} />
          </motion.div>
        ) : (
          <motion.div
            initial="initial"
            animate="animate"
            variants={listVariants}
            className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden"
          >
            {filteredPeople.map((person, index) => (
              <motion.div key={person.id} variants={listItemVariants} className="group">
                <Link
                  to={`/people/${person.id}`}
                  className="flex items-center gap-4 p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors border-b border-gray-100 dark:border-gray-700 last:border-0"
                >
                  <motion.div
                    whileHover={{ scale: 1.1 }}
                    transition={{ duration: 0.2 }}
                    className="w-12 h-12 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center text-xl"
                  >
                    {person.photo_url ? (
                      <img
                        src={person.photo_url}
                        alt={person.name}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <span className="text-2xl">{person.emoji || '🎂'}</span>
                    )}
                  </motion.div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 dark:text-white truncate">
                      {person.name}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {formatBirthday(person.birth_month, person.birth_day)} •{' '}
                      {daysUntilNextBirthday(person)} días
                    </p>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleDelete(person.id);
                    }}
                    className="text-gray-400 hover:text-red-500 transition-colors p-1 opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="w-5 h-5" />
                  </motion.button>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
