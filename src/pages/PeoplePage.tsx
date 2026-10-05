import { Plus, Users, Search, Trash2 } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { usePeopleStore } from '@/features/people/store/peopleStore';
import { formatBirthday, daysUntilNextBirthday } from '@/shared/lib/dates';
import { toast } from '@/shared/components/ui/Toast';
import { EmptyPeople, PersonCardSkeleton, ListSkeleton } from '@/shared/components';
import { listVariants, listItemVariants, fadeInUp } from '@/shared/lib/animations';
import Avatar from '@/shared/components/ui/Avatar';

/** Fallback emoji, defined once. */
const FALLBACK_EMOJI = '🎂';

/**
 * People list page.
 *
 * Uses the visual system: shell for horizontal padding, glass-card for
 * surfaces, Avatar component for consistent avatars, label-micro for
 * section labels, and the shared animation variants.
 */
export default function PeoplePage() {
  const { people, search, setSearch, deletePerson, loading } =
    usePeopleStore();

  const filteredPeople = people.filter(
    (p) => p.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = async (id: string) => {
    if (confirm('¿Eliminar esta persona?')) {
      await deletePerson(id);
      toast.success('Persona eliminada');
    }
  };

  return (
    <div className="shell flex flex-col gap-5 pb-6">
      {/* Header */}
      <motion.div
        {...fadeInUp}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="flex items-center justify-between gap-3"
      >
        <h1 className="text-2xl font-bold text-[var(--color-ink)]">Personas</h1>
        <Link
          to="/people/new"
          className="glass-card flex items-center gap-2 px-4 py-2.5
                     transition-transform duration-150 ease active:scale-95"
        >
          <Plus className="h-4 w-4 text-[var(--color-primary)]" aria-hidden />
          <span className="text-sm font-semibold text-[var(--color-ink)]">Agregar</span>
        </Link>
      </motion.div>

      {/* Search */}
      <motion.div
        {...fadeInUp}
        transition={{ duration: 0.4, delay: 0.15 }}
        className="glass-card p-4"
      >
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2
                     text-[var(--color-muted)]"
            aria-hidden
          />
          <input
            type="text"
            placeholder="Buscar por nombre..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Buscar persona por nombre"
            className="w-full pl-10 pr-4 py-2.5 border border-[var(--color-glass-border)]
                       rounded-[var(--radius-field)] bg-[var(--color-nav-fill)]
                         text-[var(--color-ink)] placeholder-[var(--color-muted)]
                         focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none
                         transition-shadow duration-150"
          />
        </div>
      </motion.div>

      {/* List / Empty / Loading */}
      <motion.div
        {...fadeInUp}
        transition={{ duration: 0.4, delay: 0.2 }}
      >
        {loading ? (
          <div className="space-y-3">
            <ListSkeleton count={5} ItemSkeleton={PersonCardSkeleton} />
          </div>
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
            className="glass-card overflow-hidden"
          >
            {filteredPeople.map((person, index) => (
              <motion.div key={person.id} variants={listItemVariants} className="group">
                <Link
                  to={`/people/${person.id}`}
                  className="flex items-center gap-4 p-4
                             hover:bg-[var(--color-glass-hover)]
                             transition-colors border-b border-[var(--color-glass-border)]
                             last:border-b-0"
                >
                  <Avatar
                    src={person.photo_url}
                    name={person.name}
                    emoji={person.emoji || FALLBACK_EMOJI}
                    className="w-12 h-12 text-xl"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-[var(--color-ink)] truncate">
                      {person.name}
                    </p>
                    <p className="text-sm text-[var(--color-muted)]">
                      {formatBirthday(person.birth_month, person.birth_day)} ·{' '}
                      {daysUntilNextBirthday(person)} {daysUntilNextBirthday(person) === 1 ? 'día' : 'días'}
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
                    className="text-[var(--color-muted)] hover:text-red-500 transition-colors p-1 opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="h-5 w-5" />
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