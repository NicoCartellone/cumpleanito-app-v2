import { Link } from 'react-router-dom';
import { Home, SearchX } from 'lucide-react';
import { motion } from 'framer-motion';
import { fadeInUp } from '@/shared/lib/animations';

export default function NotFoundPage() {
  return (
    <div className="shell flex flex-col items-center justify-center min-h-[60vh] px-4 text-center">
      <motion.div
        {...fadeInUp}
        transition={{ duration: 0.4 }}
        className="space-y-4"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
          className="w-16 h-16 rounded-full bg-[var(--color-primary-light)] dark:bg-[var(--color-primary-dark)/30] flex items-center justify-center mx-auto mb-6"
        >
          <SearchX className="h-8 w-8 text-[var(--color-primary)]" />
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="text-5xl font-bold text-[var(--color-ink)]"
        >
          404
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.15 }}
          className="text-xl font-semibold text-[var(--color-ink)]"
        >
          No encontramos esta página
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.2 }}
          className="text-[var(--color-muted)] mb-8 max-w-sm"
        >
          Puede que el enlace esté mal escrito o que la página ya no exista.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.25 }}
        >
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white font-medium rounded-[var(--radius-field)] transition-colors"
          >
            <Home className="h-4 w-4" />
            Volver al inicio
          </Link>
        </motion.div>
      </motion.div>
    </div>
  );
}