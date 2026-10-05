import { useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  MessageSquare,
  Camera,
  Edit,
  Calendar,
  MapPin,
  Gift,
  Trash2,
  Tag,
  FileText,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import { usePeopleStore } from '@/features/people/store/peopleStore';
import { formatBirthday, daysUntilNextBirthday, getAge } from '@/shared/lib/dates';
import { whatsappUrl } from '@/shared/lib/utils';
import { toast } from '@/shared/components/ui/Toast';
import Avatar from '@/shared/components/ui/Avatar';
import { fadeInUp, cardHover } from '@/shared/lib/animations';

/** Fallback emoji, defined once. */
const FALLBACK_EMOJI = '🎂';

/**
 * Person detail page.
 *
 * Uses the visual system: shell for horizontal padding, glass-hero for
 * the main card, glass-card for sections, Avatar component for
 * consistent avatars, and the shared animation variants.
 */
export default function PersonDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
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
      navigate('/people');
    }
  };

  const waUrl = person?.whatsapp ? whatsappUrl(person) : null;
  const instaUrl = person?.instagram
    ? `https://instagram.com/${person.instagram.replace('@', '')}`
    : null;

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

  if (!person) {
    return (
      <div className="shell flex flex-col items-center justify-center min-h-[50dvh] gap-4">
        <p className="text-[var(--color-muted)]">Persona no encontrada</p>
        <Link
          to="/people"
          className="glass-card flex items-center gap-2 px-4 py-2.5
                     transition-transform duration-150 ease active:scale-95"
        >
          <ArrowLeft className="h-4 w-4 text-[var(--color-primary)]" aria-hidden />
          <span className="text-sm font-semibold text-[var(--color-ink)]">Volver a personas</span>
        </Link>
      </div>
    );
  }

  const age = person.birth_year ? getAge(person) : null;
  const days = daysUntilNextBirthday(person);
  const isToday = days === 0;

  return (
    <div className="shell flex flex-col gap-5 pb-6">
      {/* Back link */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4 }}
      >
        <Link
          to="/people"
          className="inline-flex items-center gap-2 text-[var(--color-muted)] hover:text-[var(--color-primary)] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Volver
        </Link>
      </motion.div>

      {/* Hero - Person Card */}
      <motion.div
        {...fadeInUp}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="glass-hero flex flex-col items-center gap-5 p-7 text-center"
      >
        <Avatar
          src={person.photo_url}
          name={person.name}
          emoji={person.emoji || FALLBACK_EMOJI}
          className="w-24 h-24 text-5xl"
        />
        <div>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <h1 className="text-[clamp(1.75rem,5vw,2.5rem)] font-bold tracking-[-0.03em] text-[var(--color-ink)]">
              {person.name}
            </h1>
            {age !== null && (
              <span className="glass-card flex items-center gap-1.5 px-3 py-1
                         text-sm font-medium text-[var(--color-primary)]">
                {age} {age === 1 ? 'año' : 'años'}
              </span>
            )}
          </div>
          <p className="text-base text-[var(--color-muted)]">
            {formatBirthday(person.birth_month, person.birth_day)}
          </p>
        </div>

        {/* Next birthday countdown */}
        <div className="flex flex-col items-center gap-1 w-full max-w-xs">
          <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-primary)]">
            Próximo cumpleaños
          </span>
          <span className="text-[clamp(2.5rem,8vw,4rem)] font-extrabold leading-none tracking-[-0.04em] text-[var(--color-ink)] tabular-nums">
            {isToday ? '¡Hoy!' : days}
          </span>
          {isToday ? (
            <span className="text-sm font-semibold text-[var(--color-primary)]">¡Hoy! 🎉</span>
          ) : (
            <span className="text-sm uppercase tracking-[0.12em] text-[var(--color-muted)]">
              {days === 1 ? 'día' : 'días'}
            </span>
          )}
        </div>

        <div
          className="h-1.5 w-full max-w-[280px] overflow-hidden rounded-full bg-[var(--color-glass-hover)]"
          role="progressbar"
          aria-valuenow={isToday ? 100 : Math.max(0, Math.min(100, ((366 - days) / 366) * 100))}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full transition-[width] duration-500 ease
                       bg-[linear-gradient(90deg,var(--color-primary),var(--color-secondary))]"
            style={{ width: `${isToday ? 100 : Math.max(0, Math.min(100, ((366 - days) / 366) * 100))}%` }}
          />
        </div>
      </motion.div>

      {/* Info Sections */}
      <motion.div
        {...fadeInUp}
        transition={{ duration: 0.4, delay: 0.2 }}
        className="glass-card overflow-hidden"
      >
        <div className="p-5 border-b border-[var(--color-glass-border)]">
          <h2 className="label-micro">Información</h2>
        </div>
        <div className="p-5 space-y-4">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {person.relationship_type && (
              <div>
                <dt className="label-micro">Relación</dt>
                <dd className="text-[var(--color-ink)] capitalize">{person.relationship_type}</dd>
              </div>
            )}
            {person.groups && person.groups.length > 0 && (
              <div>
                <dt className="label-micro">Grupos</dt>
                <dd className="flex flex-wrap gap-1.5">
                  {person.groups.map((g) => (
                    <span
                      key={g.id}
                      className="glass-card px-2.5 py-1 text-xs font-medium text-[var(--color-primary)]"
                    >
                      {g.name}
                    </span>
                  ))}
                </dd>
              </div>
            )}
            {person.whatsapp && (
              <div className="sm:col-span-2">
                <dt className="label-micro">WhatsApp</dt>
                <dd className="flex items-center gap-2">
                  <a
                    href={whatsappUrl(person)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-[var(--color-primary)] hover:text-[var(--color-primary-dark)] font-medium transition-colors"
                  >
                    <MessageSquare className="h-4 w-4" aria-hidden />
                    Enviar mensaje
                  </a>
                </dd>
              </div>
            )}
            {person.instagram && (
              <div className="sm:col-span-2">
                <dt className="label-micro">Instagram</dt>
                <dd className="flex items-center gap-2">
                  <a
                    href={`https://instagram.com/${person.instagram.replace('@', '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-[var(--color-primary)] hover:text-[var(--color-primary-dark)] font-medium transition-colors"
                  >
                    <Camera className="h-4 w-4" aria-hidden />
                    Ver perfil
                  </a>
                </dd>
              </div>
            )}
            {person.notes && (
              <div className="sm:col-span-2">
                <dt className="label-micro">Notas</dt>
                <dd className="text-[var(--color-ink)] whitespace-pre-wrap glass-card p-4">
                  {person.notes}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </motion.div>

      {/* Actions */}
      <motion.div
        {...fadeInUp}
        transition={{ duration: 0.4, delay: 0.3 }}
        className="glass-card p-5"
      >
        <h2 className="label-micro mb-4">Acciones</h2>
        <div className="flex flex-col sm:flex-row gap-3">
          {person.whatsapp && (
            <a
              href={whatsappUrl(person)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-[var(--radius-field)] font-medium transition-colors"
            >
              <MessageSquare className="h-4 w-4" aria-hidden />
              Saludar por WhatsApp
            </a>
          )}
          <Link
            to={`/people/${person.id}/edit`}
            className="flex items-center justify-center gap-2 px-4 py-2.5 glass-card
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
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-[var(--radius-field)] font-medium transition-colors"
          >
            <Trash2 className="h-4 w-4" aria-hidden />
            Eliminar
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}