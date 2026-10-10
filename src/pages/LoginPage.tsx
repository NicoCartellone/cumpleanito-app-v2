import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail, Lock, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/features/auth/store/authStore';
import { toast } from '@/shared/components/ui/Toast';
import { fadeInUp } from '@/shared/lib/animations';
import { mapAuthErrorToSpanish } from '@/shared/lib/authErrors';

const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(1, 'Contraseña requerida'),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const navigate = useNavigate();
  const { signInWithPassword, signInWithOAuth, loading } = useAuthStore();
  const [oauthLoading, setOauthLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginForm) => {
    const { error } = await signInWithPassword(data.email, data.password);
    if (!error) {
      toast.success('¡Bienvenido!');
      navigate('/');
    } else {
      toast.error(mapAuthErrorToSpanish(error.message));
    }
  };

  const handleOAuth = async () => {
    setOauthLoading(true);
    const { error } = await signInWithOAuth('google');
    if (error) {
      toast.error(mapAuthErrorToSpanish(error.message));
    }
    setOauthLoading(false);
  };

  return (
    <div className="min-h-dvh flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="shell w-full max-w-md"
      >
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-[var(--color-ink)]">Cumpleañito</h1>
          <p className="text-[var(--color-muted)] mt-2">No te olvides de los que importan</p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="glass-card p-8"
        >
          <h2 className="text-2xl font-semibold text-center mb-6 text-[var(--color-ink)]">
            Iniciar sesión
          </h2>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label
                htmlFor="email"
                className="label-micro"
              >
                Email
              </label>
              <div className="relative mt-1.5">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-muted)] h-5 w-5" />
                <input
                  {...register('email')}
                  id="email"
                  type="email"
                  className="w-full pl-10 pr-4 py-3 border border-[var(--color-glass-border)]
                             rounded-[var(--radius-field)] bg-[var(--color-nav-fill)]
                             text-[var(--color-ink)] placeholder-[var(--color-muted)]
                             focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none"
                  placeholder="tu@email.com"
                  disabled={loading}
                />
              </div>
              {errors.email && <p className="mt-1.5 text-sm text-red-500">{errors.email.message}</p>}
            </div>

            <div>
              <label
                htmlFor="password"
                className="label-micro"
              >
                Contraseña
              </label>
              <div className="relative mt-1.5">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-muted)] h-5 w-5" />
                <input
                  {...register('password')}
                  id="password"
                  type="password"
                  className="w-full pl-10 pr-4 py-3 border border-[var(--color-glass-border)]
                             rounded-[var(--radius-field)] bg-[var(--color-nav-fill)]
                             text-[var(--color-ink)] placeholder-[var(--color-muted)]
                             focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none"
                  placeholder="••••••••"
                  disabled={loading}
                />
              </div>
              {errors.password && (
                <p className="mt-1.5 text-sm text-red-500">{errors.password.message}</p>
              )}
            </div>

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full py-3 px-4 bg-[var(--color-primary-hover)] hover:bg-[var(--color-primary)] text-white font-medium rounded-[var(--radius-field)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="h-5 w-5 animate-spin" />}
              Iniciar sesión
            </motion.button>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[var(--color-glass-border)]" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-[var(--color-glass)] text-[var(--color-muted)]">O continúa con</span>
              </div>
            </div>

            <motion.button
              type="button"
              onClick={handleOAuth}
              disabled={loading || oauthLoading}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full py-3 px-4 border border-[var(--color-glass-border)] rounded-[var(--radius-field)] font-medium text-[var(--color-ink)] hover:bg-[var(--color-glass-hover)] transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden>
                <path
                  fill="currentColor"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="currentColor"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="currentColor"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="currentColor"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              {oauthLoading ? 'Conectando...' : 'Continuar con Google'}
            </motion.button>

            <p className="mt-6 text-center text-sm text-[var(--color-muted)]">
              ¿No tenés cuenta?{' '}
              <Link to="/auth/register" className="text-[var(--color-primary)] hover:text-[var(--color-primary-dark)] font-medium">
                Regístrate
              </Link>
            </p>
          </form>
        </motion.div>
      </motion.div>
    </div>
  );
}