import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail, Lock, User, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/features/auth/store/authStore';
import { toast } from '@/shared/components/ui/Toast';
import { fadeInUp } from '@/shared/lib/animations';
import { mapAuthErrorToSpanish } from '@/shared/lib/authErrors';

const registerSchema = z
  .object({
    full_name: z.string().min(2, 'Nombre muy corto'),
    email: z.string().email('Email inválido'),
    password: z.string().min(8, 'Mínimo 8 caracteres'),
    confirmPassword: z.string(),
    birth_date: z.string().min(1, 'Fecha de nacimiento requerida'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  });

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const navigate = useNavigate();
  const { signUpWithPassword, loading } = useAuthStore();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  const password = watch('password');

  const onSubmit = async (data: RegisterForm) => {
    const { error } = await signUpWithPassword(data.email, data.password, {
      full_name: data.full_name,
      birth_date: data.birth_date,
    });
    if (!error) {
      toast.success('¡Cuenta creada! Revisá tu email para confirmar.');
      navigate('/auth/login');
    } else {
      toast.error(mapAuthErrorToSpanish(error.message));
    }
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
            Crear cuenta
          </h2>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label
                htmlFor="full_name"
                className="label-micro"
              >
                Nombre
              </label>
              <div className="relative mt-1.5">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-muted)] h-5 w-5" />
                <input
                  {...register('full_name')}
                  id="full_name"
                  type="text"
                  className="w-full pl-10 pr-4 py-3 border border-[var(--color-glass-border)]
                             rounded-[var(--radius-field)] bg-[var(--color-nav-fill)]
                             text-[var(--color-ink)] placeholder-[var(--color-muted)]
                             focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none"
                  placeholder="Tu nombre"
                  disabled={loading}
                />
              </div>
              {errors.full_name && <p className="mt-1.5 text-sm text-red-500">{errors.full_name.message}</p>}
            </div>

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
                htmlFor="birth_date"
                className="label-micro"
              >
                Fecha de nacimiento
              </label>
              <div className="relative mt-1.5">
                <input
                  {...register('birth_date')}
                  id="birth_date"
                  type="date"
                  max={new Date().toISOString().split('T')[0]}
                  className="w-full pl-4 pr-4 py-3 border border-[var(--color-glass-border)]
                             rounded-[var(--radius-field)] bg-[var(--color-nav-fill)]
                             text-[var(--color-ink)] placeholder-[var(--color-muted)]
                             focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none"
                  disabled={loading}
                />
              </div>
              {errors.birth_date && <p className="mt-1.5 text-sm text-red-500">{errors.birth_date.message}</p>}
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
              {errors.password && <p className="mt-1.5 text-sm text-red-500">{errors.password.message}</p>}
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="label-micro"
              >
                Confirmar contraseña
              </label>
              <div className="relative mt-1.5">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-muted)] h-5 w-5" />
                <input
                  {...register('confirmPassword')}
                  id="confirmPassword"
                  type="password"
                  className="w-full pl-10 pr-4 py-3 border border-[var(--color-glass-border)]
                             rounded-[var(--radius-field)] bg-[var(--color-nav-fill)]
                             text-[var(--color-ink)] placeholder-[var(--color-muted)]
                             focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none"
                  placeholder="••••••••"
                  disabled={loading}
                />
              </div>
              {errors.confirmPassword && <p className="mt-1.5 text-sm text-red-500">{errors.confirmPassword.message}</p>}
            </div>

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full py-3 px-4 bg-[var(--color-primary-hover)] hover:bg-[var(--color-primary)] text-white font-medium rounded-[var(--radius-field)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="h-5 w-5 animate-spin" />}
              Crear cuenta
            </motion.button>

            <p className="mt-6 text-center text-sm text-[var(--color-muted)]">
              ¿Ya tenés cuenta?{' '}
              <Link to="/auth/login" className="text-[var(--color-primary)] hover:text-[var(--color-primary-dark)] font-medium">
                Iniciar sesión
              </Link>
            </p>
          </form>
        </motion.div>
      </motion.div>
    </div>
  );
}