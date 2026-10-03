import { Plus, Users, Edit, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useGroupsStore } from '@/features/groups/store/groupsStore';
import { toast } from '@/shared/components/ui/Toast';
import { EmptyGroups, ListSkeleton } from '@/shared/components';
import { listVariants, listItemVariants, cardHover } from '@/shared/lib/animations';

export default function GroupsPage() {
  const { groups, fetchGroups, deleteGroup, loading } = useGroupsStore();

  const handleDelete = async (id: string) => {
    if (confirm('¿Eliminar este grupo?')) {
      await deleteGroup(id);
      toast.success('Grupo eliminado');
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
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Grupos</h1>
          <Link
            to="/groups/new"
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            Crear grupo
          </Link>
        </motion.div>

        {loading ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <motion.div key={i} className="flex items-center gap-4 p-4">
                <motion.div
                  animate={{
                    backgroundColor: [
                      'hsl(var(--muted))',
                      'hsl(var(--muted) / 0.5)',
                      'hsl(var(--muted))',
                    ],
                  }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
                  className="w-12 h-12 rounded-full bg-gray-200 dark:bg-gray-700"
                />
                <div className="flex-1 space-y-2">
                  <motion.div
                    animate={{
                      backgroundColor: [
                        'hsl(var(--muted))',
                        'hsl(var(--muted) / 0.5)',
                        'hsl(var(--muted))',
                      ],
                    }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
                    className="h-4 w-3/4 rounded bg-gray-200 dark:bg-gray-700"
                  />
                  <motion.div
                    animate={{
                      backgroundColor: [
                        'hsl(var(--muted))',
                        'hsl(var(--muted) / 0.5)',
                        'hsl(var(--muted))',
                      ],
                    }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
                    className="h-3 w-1/2 rounded bg-gray-200 dark:bg-gray-700"
                  />
                </div>
              </motion.div>
            ))}
          </motion.div>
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
            className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden"
          >
            {groups.map((group) => (
              <motion.div key={group.id} variants={listItemVariants} className="group">
                <Link
                  to={`/groups/${group.id}`}
                  className="flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors border-b border-gray-100 dark:border-gray-700 last:border-0"
                >
                  <motion.div
                    whileHover={{ scale: 1.1 }}
                    transition={{ duration: 0.2 }}
                    className="w-12 h-12 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center text-xl"
                  >
                    {group.emoji || '📁'}
                  </motion.div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 dark:text-white truncate">
                      {group.name}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{group.color}</p>
                  </div>
                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Link
                      to={`/groups/${group.id}/edit`}
                      className="p-2 text-gray-400 hover:text-purple-600 transition-colors"
                    >
                      <motion.svg
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        className="w-4 h-4"
                      >
                        <path
                          d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          fill="none"
                        />
                        <path
                          d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          fill="none"
                        />
                      </motion.svg>
                    </Link>
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={(e) => {
                        e.preventDefault();
                        handleDelete(group.id);
                      }}
                      className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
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
