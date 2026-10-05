import { motion } from 'framer-motion';
import { Plus, Calendar, Users, Search, Bell, Gift, CalendarX, BellOff, Inbox } from 'lucide-react';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
    variant?: 'primary' | 'secondary';
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  illustration?: 'calendar' | 'people' | 'search' | 'notifications' | 'gifts' | 'inbox';
}

const illustrations: Record<string, React.ReactNode> = {
  calendar: (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="w-24 h-24 mx-auto mb-6 text-[var(--color-muted)]"
    >
      <Calendar className="w-full h-full" />
    </motion.div>
  ),
  people: (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="w-24 h-24 mx-auto mb-6 text-[var(--color-muted)]"
    >
      <Users className="w-full h-full" />
    </motion.div>
  ),
  search: (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="w-24 h-24 mx-auto mb-6 text-[var(--color-muted)]"
    >
      <Search className="w-full h-full" />
    </motion.div>
  ),
  notifications: (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="w-24 h-24 mx-auto mb-6 text-[var(--color-muted)]"
    >
      <Bell className="w-full h-full" />
    </motion.div>
  ),
  gifts: (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="w-24 h-24 mx-auto mb-6 text-[var(--color-muted)]"
    >
      <Gift className="w-full h-full" />
    </motion.div>
  ),
  inbox: (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="w-24 h-24 mx-auto mb-6 text-[var(--color-muted)]"
    >
      <Inbox className="w-full h-full" />
    </motion.div>
  ),
};

export function EmptyState({
  icon,
  title,
  description,
  action,
  secondaryAction,
  illustration,
}: EmptyStateProps) {
  const content = (
    <div className="text-center py-12 px-4">
      {illustration && illustrations[illustration]}
      {icon && !illustration && (
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="w-16 h-16 mx-auto mb-6 text-[var(--color-muted)] flex items-center justify-center"
        >
          {icon}
        </motion.div>
      )}

      <motion.h3
        initial={{ y: 10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.3, delay: 0.3 }}
        className="text-lg font-semibold text-[var(--color-ink)] mb-2"
      >
        {title}
      </motion.h3>

      <motion.p
        initial={{ y: 10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.3, delay: 0.4 }}
        className="text-[var(--color-muted)] mb-6 max-w-xs mx-auto"
      >
        {description}
      </motion.p>

      <motion.div
        initial={{ y: 10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.3, delay: 0.5 }}
        className="flex flex-col sm:flex-row gap-3 justify-center items-center"
      >
        {action && (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={action.onClick}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-[var(--radius-field)] font-medium transition-colors ${
              action.variant === 'secondary'
                ? 'border border-[var(--color-glass-border)] text-[var(--color-ink)] hover:bg-[var(--color-glass-hover)]'
                : 'bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white'
            }`}
          >
            {action.label}
          </motion.button>
        )}
        {secondaryAction && (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={secondaryAction.onClick}
            className="flex items-center gap-2 px-5 py-2.5 rounded-[var(--radius-field)] font-medium text-[var(--color-muted)] hover:text-[var(--color-ink)] transition-colors"
          >
            {secondaryAction.label}
          </motion.button>
        )}
      </motion.div>
    </div>
  );

  return (
    <div className="glass-card">
      {content}
    </div>
  );
}

// Specialized empty states
export function EmptyPeople({ onAdd }) {
  return (
    <EmptyState
      illustration="people"
      title="No hay personas aún"
      description="Agregá tu primer cumpleaños para empezar a recibir recordatorios."
      action={{ label: 'Agregar persona', onClick: onAdd }}
    />
  );
}

export function EmptyGroups({ onCreate }) {
  return (
    <EmptyState
      illustration="people"
      title="No hay grupos aún"
      description="Organizá tus contactos en grupos como Familia, Amigos, Trabajo..."
      action={{ label: 'Crear grupo', onClick: onCreate }}
    />
  );
}

export function EmptySearch({ onClear }) {
  return (
    <EmptyState
      illustration="search"
      title="No se encontraron resultados"
      description="Probá con otra búsqueda o limpiá los filtros."
      action={{ label: 'Limpiar filtros', onClick: onClear, variant: 'secondary' }}
    />
  );
}

export function EmptyNotifications() {
  return (
    <EmptyState
      illustration="notifications"
      title="No hay notificaciones"
      description="Cuando tengas cumpleaños próximos, aparecerán aquí."
    />
  );
}

export function EmptyCalendar() {
  return (
    <EmptyState
      illustration="calendar"
      title="No hay cumpleaños este mes"
      description="Agregá personas para ver sus cumpleaños en el calendario."
    />
  );
}

export function EmptyGifts() {
  return (
    <EmptyState
      illustration="gifts"
      title="Sin ideas de regalo"
      description="Agregá ideas en el perfil de cada persona para no olvidarlas."
    />
  );
}