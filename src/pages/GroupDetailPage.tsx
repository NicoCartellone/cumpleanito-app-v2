import { useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Users, Edit, Trash2, Calendar, Gift } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import { useGroupsStore } from '@/features/groups/store/groupsStore';
import { usePeopleStore } from '@/features/people/store/peopleStore';
import { formatBirthday, daysUntilNextBirthday, getUpcomingBirthdays } from '@/shared/lib/dates';
import { toast } from '@/shared/components/ui/Toast';
import Avatar from '@/shared/components/ui/Avatar';
import { fadeInUp } from '@/shared/lib/animations';

export default function GroupDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { groups, fetchGroups, deleteGroup } = useGroupsStore();
  const { people, fetchPeople } = usePeopleStore();
  const [group, setGroup] = useState<(typeof groups)[0] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchGroups();
    fetchPeople();
  }, [fetchGroups, fetchPeople]);

  useEffect(() => {
    if (id && groups.length > 0) {
      const found = groups.find((g) => g.id === id);
      setGroup(found || null);
      setLoading(false);
    }
  }, [id, groups]);

  const groupMembers = people.filter((p) => p.groups?.some((g) => g.id === id));
  const upcoming = getUpcomingBirthdays(groupMembers, 30);

  if (loading) {
    return (
      <div className="shell flex items-center justify-center min-h-[50dvh]">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="h-12 w-12 border-4 border-[var(--color-primary)] border-t-transparent rounded-full"
        />
      </div>
    );
  }

if (!group) {
    return (
      <div className="shell flex flex-col items-center justify-center min-h-[50dvh] gap-4">
        <p className="text-[var(--color-muted)]">Grupo no encontrado</p>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Link
            to="/groups"
            className="glass-card flex items-center gap-2 px-4 py-2.5
                       transition-transform duration-150 ease active:scale-95"
          >
            <ArrowLeft className="h-4 w-4 text-[var(--color-primary)]" aria-hidden />
            <span className="text-sm font-semibold text-[var(--color-ink)]">Volver a grupos</span>
          </Link>
        </motion.div>
      </div>
    );
  }

  const handleDelete = async () => {
    if (confirm('¿Eliminar este grupo?')) {
      await deleteGroup(id!);
      toast.success('Grupo eliminado');
      navigate('/groups');
    }
  };

  return (
    <div className="shell flex flex-col gap-5 pb-6">
      {/* Back link */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4 }}
      >
        <Link
          to="/groups"
          className="inline-flex items-center gap-2 text-[var(--color-muted)] hover:text-[var(--color-primary)] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Volver
        </Link>
      </motion.div>

      {/* Hero - Group Card */}
      <motion.div
        {...fadeInUp}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="glass-hero flex flex-col items-center gap-4 p-7 text-center"
      >
        <div className="w-20 h-20 rounded-full bg-[var(--color-nav-fill)] flex items-center justify-center text-4xl">
          {group.emoji || '📁'}
        </div>
        <div>
          <h1 className="text-[clamp(1.75rem,5vw,2.5rem)] font-bold tracking-[-0.03em] text-[var(--color-ink)]">
            {group.name}
          </h1>
          <p className="text-[var(--color-muted)] mt-1">{groupMembers.length} {groupMembers.length === 1 ? 'persona' : 'personas'}</p>
        </div>
      </motion.div>

      {/* Upcoming birthdays */}
      {upcoming.length > 0 && (
        <motion.section
          {...fadeInUp}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="glass-card overflow-hidden"
        >
          <div className="p-5 border-b border-[var(--color-glass-border)]">
            <h2 className="label-micro flex items-center gap-2">
              <Calendar className="h-4 w-4" aria-hidden />
              Próximos cumpleaños
            </h2>
          </div>
          <ul>
            {upcoming.slice(0, 10).map((item) => (
              <li key={item.person.id}>
                <Link
                  to={`/people/${item.person.id}`}
                  className="flex items-center gap-3 rounded-[var(--radius-field)] px-2 py-2
                             transition-colors hover:bg-[var(--color-glass-hover)]"
                >
                  <Avatar
                    src={item.person.photo_url}
                    name={item.person.name}
                    emoji={item.person.emoji || '🎂'}
                    className="h-9 w-9 text-lg"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-[var(--color-ink)]">
                      {item.person.name}
                    </span>
                    <span className="block text-xs text-[var(--color-muted)]">
                      {formatBirthday(item.person.birth_month, item.person.birth_day)}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-[var(--color-primary)] tabular-nums">
                    {item.daysUntil === 0 ? '¡Hoy!' : `en ${item.daysUntil} d`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </motion.section>
      )}

      {/* Members */}
      <motion.section
        {...fadeInUp}
        transition={{ duration: 0.4, delay: 0.3 }}
        className="glass-card overflow-hidden"
      >
        <div className="p-5 border-b border-[var(--color-glass-border)]">
          <h2 className="label-micro flex items-center gap-2">
            <Users className="h-4 w-4" aria-hidden />
            Miembros ({groupMembers.length})
          </h2>
        </div>
        {groupMembers.length === 0 ? (
          <div className="p-8 text-center text-[var(--color-muted)]">
            No hay personas en este grupo
          </div>
        ) : (
          <ul>
            {groupMembers.map((person) => (
              <li key={person.id}>
                <Link
                  to={`/people/${person.id}`}
                  className="flex items-center gap-3 rounded-[var(--radius-field)] px-2 py-2
                             transition-colors hover:bg-[var(--color-glass-hover)]"
                >
                  <Avatar
                    src={person.photo_url}
                    name={person.name}
                    emoji={person.emoji || '🎂'}
                    className="h-9 w-9 text-lg"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-[var(--color-ink)]">
                      {person.name}
                    </span>
                    <span className="block text-xs text-[var(--color-muted)]">
                      {formatBirthday(person.birth_month, person.birth_day)} ·{' '}
                      {daysUntilNextBirthday(person)} {daysUntilNextBirthday(person) === 1 ? 'día' : 'días'}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </motion.section>

      {/* Actions */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.4 }}
        className="glass-card p-5"
      >
        <h2 className="label-micro mb-4">Acciones</h2>
        <div className="flex gap-3">
          <Link
            to={`/groups/${group.id}/edit`}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 glass-card
                       text-[var(--color-primary)] font-medium transition-colors
                       hover:bg-[var(--color-glass-hover)]"
          >
            <Edit className="h-4 w-4" aria-hidden />
            Editar
          </Link>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleDelete}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-[var(--radius-field)] font-medium transition-colors"
          >
            <Trash2 className="h-4 w-4" aria-hidden />
            Eliminar
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}