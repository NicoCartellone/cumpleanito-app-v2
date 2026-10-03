import { useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  MessageSquare,
  Camera,
  Edit,
  Calendar,
  MapPin,
  Gift,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePeopleStore } from '@/features/people/store/peopleStore';
import { formatBirthday, daysUntilNextBirthday, getAge } from '@/shared/lib/dates';
import { whatsappUrl } from '@/shared/lib/utils';
import { toast } from '@/shared/components/ui/Toast';

export default function PersonDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { people, fetchPeople, deletePerson } = usePeopleStore();
  const [person, setPerson] = useState<(typeof people)[0] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPeople();
  }, [fetchPeople]);

  useEffect(() => {
    if (id && people.length > 0) {
      const found = people.find((p) => p.id === id);
      setPerson(found || null);
      setLoading(false);
    }
  }, [id, people]);

  const handleDelete = async () => {
    if (confirm('¿Eliminar esta persona?')) {
      await deletePerson(id!);
      toast.success('Persona eliminada');
      window.history.back();
    }
  };

  const waUrl = person?.whatsapp ? whatsappUrl(person) : null;
  const instaUrl = person?.instagram
    ? `https://instagram.com/${person.instagram.replace('@', '')}`
    : null;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600" />
      </div>
    );
  }

  if (!person) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Persona no encontrada</p>
      </div>
    );
  }

  const age = person.birth_year ? getAge(person) : null;
  const days = daysUntilNextBirthday(person);
  const isToday = days === 0;

  return (
    <div className="p-4 sm:p-6">
      <Link
        to="/people"
        className="inline-flex items-center gap-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 mb-4"
      >
        <ArrowLeft className="w-4 h-4" />
        Volver
      </Link>

      <div className="max-w-2xl mx-auto space-y-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center text-3xl">
              {person.photo_url ? (
                <img
                  src={person.photo_url}
                  alt={person.name}
                  className="w-20 h-20 rounded-full object-cover"
                />
              ) : (
                <span className="text-4xl">{person.emoji || '🎂'}</span>
              )}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{person.name}</h1>
                {age !== null && (
                  <span className="bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 px-3 py-1 rounded-full text-sm font-medium">
                    {age} años
                  </span>
                )}
              </div>
              <p className="text-gray-500 dark:text-gray-400 mt-1">
                {formatBirthday(person.birth_month, person.birth_day)}
              </p>
            </div>
          </div>

          <div className="mt-6 p-4 rounded-lg bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Próximo cumpleaños</p>
                <p className="text-3xl font-bold text-purple-700 dark:text-purple-300">
                  {isToday ? '¡HOY! 🎉' : `En ${days} día${days !== 1 ? 's' : ''}`}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-500 dark:text-gray-400">Fecha</p>
                <p className="text-xl font-medium text-gray-900 dark:text-white">
                  {formatBirthday(person.birth_month, person.birth_day)}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="border-b border-gray-200 dark:border-gray-700">
            <nav className="flex gap-4 px-6" aria-label="Tabs">
              <button className="py-3 px-1 border-b-2 border-purple-600 text-purple-600 font-medium text-sm">
                Info
              </button>
              <button className="py-3 px-1 border-b-2 border-transparent text-gray-500 hover:text-gray-700 font-medium text-sm">
                Notas
              </button>
              <button className="py-3 px-1 border-b-2 border-transparent text-gray-500 hover:text-gray-700 font-medium text-sm">
                Acciones
              </button>
            </nav>
          </div>

          <div className="p-6 space-y-4">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {person.relationship_type && (
                <div>
                  <dt className="text-sm text-gray-500 dark:text-gray-400">Relación</dt>
                  <dd className="text-gray-900 dark:text-white capitalize">
                    {person.relationship_type}
                  </dd>
                </div>
              )}
              {person.groups && person.groups.length > 0 && (
                <div>
                  <dt className="text-sm text-gray-500 dark:text-gray-400">Grupos</dt>
                  <dd className="flex flex-wrap gap-1">
                    {person.groups.map((g) => (
                      <span
                        key={g.id}
                        className="px-2 py-1 text-xs bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded-full"
                      >
                        {g.name}
                      </span>
                    ))}
                  </dd>
                </div>
              )}
              {waUrl && (
                <div className="sm:col-span-2">
                  <dt className="text-sm text-gray-500 dark:text-gray-400">WhatsApp</dt>
                  <dd className="flex items-center gap-2">
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-purple-600 hover:text-purple-500 font-medium"
                    >
                      <MessageSquare className="w-4 h-4" />
                      Enviar mensaje
                    </a>
                  </dd>
                </div>
              )}
              {instaUrl && (
                <div className="sm:col-span-2">
                  <dt className="text-sm text-gray-500 dark:text-gray-400">Instagram</dt>
                  <dd className="flex items-center gap-2">
                    <a
                      href={instaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-purple-600 hover:text-purple-500 font-medium"
                    >
                      <Camera className="w-4 h-4" />
                      Ver perfil
                    </a>
                  </dd>
                </div>
              )}
              {person.notes && (
                <div className="sm:col-span-2">
                  <dt className="text-sm text-gray-500 dark:text-gray-400">Notas</dt>
                  <dd className="text-gray-900 dark:text-white whitespace-pre-wrap">
                    {person.notes}
                  </dd>
                </div>
              )}
            </dl>

            <div className="pt-4 border-t border-gray-200 dark:border-gray-700 flex flex-wrap gap-3">
              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors"
                >
                  <MessageSquare className="w-4 h-4" />
                  Saludar por WhatsApp
                </a>
              )}
              <Link
                to={`/people/${person.id}/edit`}
                className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition-colors"
              >
                <Edit className="w-4 h-4" />
                Editar
              </Link>
              <button
                onClick={handleDelete}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Eliminar
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
