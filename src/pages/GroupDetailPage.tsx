import { useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { ArrowLeft, Users, Edit, Trash2, Calendar, Gift } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useGroupsStore } from '@/features/groups/store/groupsStore';
import { usePeopleStore } from '@/features/people/store/peopleStore';
import { formatBirthday, daysUntilNextBirthday, getUpcomingBirthdays } from '@/shared/lib/dates';
import { toast } from '@/shared/components/ui/Toast';

export default function GroupDetailPage() {
  const { id } = useParams<{ id: string }>();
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

  const handleDelete = async () => {
    if (confirm('¿Eliminar este grupo?')) {
      await deleteGroup(id!);
      toast.success('Grupo eliminado');
      window.history.back();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600" />
      </div>
    );
  }

  if (!group) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Grupo no encontrado</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto">
      <Link
        to="/groups"
        className="inline-flex items-center gap-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 mb-4"
      >
        <ArrowLeft className="w-4 h-4" />
        Volver
      </Link>

      <div className="space-y-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center text-3xl">
              {group.emoji || '📁'}
            </div>
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{group.name}</h1>
              <p className="text-gray-500 dark:text-gray-400 mt-1">
                {groupMembers.length} personas
              </p>
            </div>
            <div className="flex gap-2">
              <Link
                to={`/groups/${group.id}/edit`}
                className="p-2 text-gray-400 hover:text-purple-600 transition-colors"
              >
                <Edit className="w-5 h-5" />
              </Link>
              <button
                onClick={handleDelete}
                className="p-2 text-gray-400 hover:text-red-500 transition-colors"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {upcoming.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="p-4 border-b border-gray-200 dark:border-gray-700">
              <h2 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Próximos cumpleaños
              </h2>
            </div>
            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {upcoming.map((item) => (
                <Link
                  key={item.person.id}
                  to={`/people/${item.person.id}`}
                  className="flex items-center gap-4 p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                    {item.person.photo_url ? (
                      <img
                        src={item.person.photo_url}
                        alt={item.person.name}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    ) : (
                      <span className="text-xl">{item.person.emoji || '🎂'}</span>
                    )}
                  </div>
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
              ))}
            </div>
          </div>
        )}

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
              <Users className="w-5 h-5" />
              Miembros ({groupMembers.length})
            </h2>
          </div>
          {groupMembers.length === 0 ? (
            <div className="p-8 text-center text-gray-500 dark:text-gray-400">
              No hay personas en este grupo
            </div>
          ) : (
            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {groupMembers.map((person) => (
                <Link
                  key={person.id}
                  to={`/people/${person.id}`}
                  className="flex items-center gap-4 p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                    {person.photo_url ? (
                      <img
                        src={person.photo_url}
                        alt={person.name}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    ) : (
                      <span className="text-lg">{person.emoji || '🎂'}</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 dark:text-white truncate">
                      {person.name}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {formatBirthday(person.birth_month, person.birth_day)} •{' '}
                      {daysUntilNextBirthday(person)} días
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
