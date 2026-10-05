import { Plus, Users, Edit, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useGroupsStore } from '@/features/groups/store/groupsStore';
import { toast } from '@/shared/components/ui/Toast';
import { EmptyGroups, ListSkeleton } from '@/shared/components';
import { listVariants, listItemVariants, fadeInUp } from '@/shared/lib/animations';

export default function GroupsPage() {
  const { groups, fetchGroups, deleteGroup, loading } = useGroupsStore();
  const navigate = useNavigate();

  const handleDelete = async (id: string) => {
    if (confirm('¿Eliminar este grupo?')) {
      await deleteGroup(id);
      toast.success('Grupo eliminado');
    }
  };

  const handleEdit = (id: string) => {
    navigate(`/groups/${id}/edit`);
  };

  return (
    <div className="shell flex flex-col gap-5 pb-6">
      {/* Header */}
      <motion.div
        {...fadeInUp}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="flex items-center justify-between gap-3"
      >
        <h1 className="text-2xl font-bold text-[var(--color-ink)]">Grupos</h1>
        <Link
          to="/groups/new"
          className="glass-card flex items-center gap-2 px-4 py-2.5
                     transition-transform duration-150 ease active:scale-95"
        >
          <Plus className="h-4 w-4 text-[var(--color-primary)]" aria-hidden />
          <span className="text-sm font-semibold text-[var(--color-ink)]">Crear grupo</span>
        </Link>
      </motion.div>

      {/* List / Empty / Loading */}
      <motion.div
        {...fadeInUp}
        transition={{ duration: 0.4, delay: 0.15 }}
      >
        {loading ? (
          <div className="space-y-3">
            <ListSkeleton count={5} ItemSkeleton={ListSkeleton.ItemSkeleton || ListSkeleton} />
          </div>
        ) : groups.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
          >
            <EmptyGroups onCreate={() => (window.location.href = '/groups/new')} />
          </motion.div>
        ) : (
          <motion.div
            initial="initial"
            animate="animate"
            variants={listVariants}
            className="glass-card overflow-hidden"
          >
            {groups.map((group) => (
              <motion.div key={group.id} variants={listItemVariants} className="group">
                <Link
                  to={`/groups/${group.id}`}
                  className="flex items-center justify-between p-4
                             hover:bg-[var(--color-glass-hover)]
                             transition-colors border-b border-[var(--color-glass-border)]
                             last:border-b-0"
                >
                  <div className="w-12 h-12 rounded-full bg-[var(--color-primary-light)] dark:bg-[var(--color-primary-dark)/30] flex items-center justify-center text-xl">
                    {group.emoji || '📁'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-[var(--color-ink)] truncate">
                      {group.name}
                    </p>
                    <p className="text-sm text-[var(--color-muted)]">{group.color}</p>
                  </div>
                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleEdit(group.id);
                      }}
                      className="p-2 text-[var(--color-muted)] hover:text-[var(--color-primary)] transition-colors"
                    >
                      <svg
                        className="h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden
                      >
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                      </svg>
                    </button>
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={(e) => {
                        e.preventDefault();
                        handleDelete(group.id);
                      }}
                      className="text-[var(--color-muted)] hover:text-red-500 transition-colors p-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </motion.button>
                  </div>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}