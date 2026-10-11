import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, User, Bell, Shield, Camera, Image as ImageIcon, Sun, Moon, Smartphone } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/features/auth/store/authStore';
import { toast } from '@/shared/components/ui/Toast';
import { fadeInUp } from '@/shared/lib/animations';

const profileSchema = z.object({
  display_name: z.string().min(2).optional(),
  birth_date: z.string().optional(),
  timezone: z.string().optional(),
});

type ProfileForm = z.infer<typeof profileSchema>;

const COMMON_TIMEZONES = [
  'America/Argentina/Buenos_Aires',
  'America/Mexico_City',
  'America/Bogota',
  'America/Lima',
  'America/Santiago',
  'America/Caracas',
  'America/New_York',
  'Europe/Madrid',
  'UTC',
];

export default function SettingsPage() {
  const navigate = useNavigate();
  const { profile, updateProfile, signOut, user, notificationPrefs, updateNotificationPrefs } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'profile' | 'notifications' | 'account'>('profile');
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [notifLoading, setNotifLoading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      display_name: profile?.display_name || user?.user_metadata?.full_name || '',
      birth_date: profile?.birth_date ? profile.birth_date.split('T')[0] : '',
      timezone: profile?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
  });

  const onSubmit = async (data: ProfileForm) => {
    try {
      await updateProfile({
        display_name: data.display_name,
        birth_date: data.birth_date || undefined,
        timezone: data.timezone,
      });
      toast.success('Perfil actualizado');
    } catch (err) {
      toast.error('Error actualizando perfil');
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error('La foto no puede superar 2MB');
        return;
      }
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth/login');
  };

  return (
    <div className="shell flex flex-col gap-5 pb-6">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-2"
      >
        <h1 className="text-2xl font-bold text-[var(--color-ink)]">Ajustes</h1>
      </motion.div>

      {/* Tabs */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="glass-card overflow-hidden"
      >
        <nav
          className="flex border-b border-[var(--color-glass-border)]"
          aria-label="Settings tabs"
        >
          {[
            { id: 'profile', label: 'Perfil', icon: User },
            { id: 'notifications', label: 'Notificaciones', icon: Bell },
            { id: 'account', label: 'Cuenta', icon: Shield },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                  : 'border-transparent text-[var(--color-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="p-5">
          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <motion.form
              onSubmit={handleSubmit(onSubmit)}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.1 }}
              className="space-y-6"
            >
              <div>
                <label className="label-micro">Avatar</label>
                <div className="flex items-center gap-4">
                  <div className="relative w-20 h-20 rounded-full bg-[var(--color-nav-fill)] overflow-hidden flex items-center justify-center">
                    {avatarPreview || profile?.avatar_url || user?.user_metadata?.avatar_url ? (
                      <img
                        src={
                          avatarPreview || profile?.avatar_url || user?.user_metadata?.avatar_url
                        }
                        alt="Avatar"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="h-10 w-10 text-[var(--color-muted)]" />
                    )}
                    <label className="absolute bottom-0 right-0 bg-[var(--color-primary)] text-white p-2 rounded-full hover:bg-[var(--color-primary-dark)] cursor-pointer transition-colors">
                      <Camera className="h-4 w-4" />
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarChange}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  <div className="text-sm text-[var(--color-muted)]">
                    <p>JPG, PNG hasta 2MB</p>
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="display_name"
                  className="label-micro"
                >
                  Nombre visible
                </label>
                <input
                  {...register('display_name')}
                  id="display_name"
                  type="text"
                  className="w-full px-4 py-2.5 border border-[var(--color-glass-border)]
                             rounded-[var(--radius-field)] bg-[var(--color-nav-fill)]
                             text-[var(--color-ink)] placeholder-[var(--color-muted)]
                             focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none
                             transition-shadow duration-150"
                />
                {errors.display_name && <p className="mt-1 text-sm text-red-500">{errors.display_name.message}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="birth_date"
                    className="label-micro"
                  >
                    Fecha de nacimiento
                  </label>
                  <input
                    {...register('birth_date')}
                    id="birth_date"
                    type="date"
                    max={new Date().toISOString().split('T')[0]}
                    className="w-full px-4 py-2.5 border border-[var(--color-glass-border)]
                               rounded-[var(--radius-field)] bg-[var(--color-nav-fill)]
                               text-[var(--color-ink)] focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="timezone"
                    className="label-micro"
                  >
                    Zona horaria
                  </label>
                  <select
                    {...register('timezone')}
                    id="timezone"
                    className="w-full px-4 py-2.5 border border-[var(--color-glass-border)]
                               rounded-[var(--radius-field)] bg-[var(--color-nav-fill)]
                               text-[var(--color-ink)] focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none"
                  >
                    {COMMON_TIMEZONES.map((tz) => (
                      <option key={tz} value={tz}>
                        {tz}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white font-medium rounded-[var(--radius-field)] transition-colors"
              >
                Guardar cambios
              </button>
            </motion.form>
          )}

          {/* Notifications Tab */}
          {activeTab === 'notifications' && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.1 }}
              className="space-y-6"
            >
              <div className="p-4 rounded-[var(--radius-field)] bg-[var(--color-primary-light)] border border-[var(--color-primary)]">
                <div className="flex items-center gap-3">
                  <Bell className="h-6 w-6 text-[var(--color-primary)]" />
                  <div>
                    <h3 className="font-medium text-[var(--color-ink)]">
                      Recordatorios de cumpleaños
                    </h3>
                    <p className="text-sm text-[var(--color-muted)]">
                      Te avisamos 7 días antes, 1 día antes y el día del cumpleaños
                    </p>
                  </div>
                </div>
              </div>

              <div className="glass-card p-4">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-5 h-5 text-[var(--color-primary)] border-[var(--color-glass-border)] rounded focus:ring-[var(--color-primary)]"
                    checked={notificationPrefs?.enabled ?? true}
                    onChange={async (e) => {
                      setNotifLoading(true);
                      try {
                        await updateNotificationPrefs({ enabled: e.target.checked });
                        toast.success(e.target.checked ? 'Notificaciones activadas' : 'Notificaciones desactivadas');
                      } catch {
                        toast.error('Error guardando preferencia');
                      } finally {
                        setNotifLoading(false);
                      }
                    }}
                    disabled={notifLoading}
                  />
                  <span className="text-[var(--color-ink)]">Activar notificaciones push</span>
                </label>
                <p className="text-sm text-[var(--color-muted)] mt-1 ml-8">
                  Recibirás notificaciones aunque la app esté cerrada
                </p>
              </div>

              <div className="glass-card p-4">
                <Link
                  to="/onboarding?mode=notifications"
                  className="flex items-center gap-3 p-3 bg-[var(--color-glass)] rounded-[var(--radius-field)] hover:bg-[var(--color-glass-hover)] transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-[var(--color-primary-light)] flex items-center justify-center">
                    <Smartphone className="h-5 w-5 text-[var(--color-primary)]" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-[var(--color-ink)]">Activar en este dispositivo</p>
                    <p className="text-sm text-[var(--color-muted)]">
                      Configurá notificaciones push para este teléfono/navegador
                    </p>
                  </div>
                  <span className="text-[var(--color-muted)]">→</span>
                </Link>
              </div>

              <div className="text-sm text-[var(--color-muted)]">
                <p className="mb-1">Próximamente:</p>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>Personalizar por tipo de relación (Familia, Amigos, Trabajo...)</li>
                  <li>Elegir días específicos (14, 7, 3, 1, 0 días antes)</li>
                  <li>Notificaciones de recordatorios de regalos</li>
                </ul>
              </div>
            </motion.div>
          )}

          {/* Account Tab */}
          {activeTab === 'account' && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.1 }}
              className="space-y-6"
            >
              <div className="glass-card p-4">
                <h3 className="label-micro mb-2">Apariencia</h3>
                <div className="flex items-center gap-3">
                  <Sun className="h-5 w-5 text-yellow-500" />
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="theme"
                      className="w-4 h-4 text-[var(--color-primary)]"
                      defaultChecked
                    />
                    Sistema (automático)
                  </label>
                </div>
                <div className="flex items-center gap-3 mt-2">
                  <Moon className="h-5 w-5 text-purple-500" />
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="theme" className="w-4 h-4 text-[var(--color-primary)]" />
                    Oscuro
                  </label>
                </div>
                <div className="flex items-center gap-3 mt-2">
                  <Sun className="h-5 h-5 text-yellow-500" />
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="theme" className="w-4 h-4 text-[var(--color-primary)]" />
                    Claro
                  </label>
                </div>
              </div>

              <div className="glass-card p-4">
                <h3 className="label-micro mb-2">Datos</h3>
                <p className="text-sm text-[var(--color-muted)] mb-3">
                  Tus datos son tuyos. Podés exportarlos o eliminarlos cuando quieras.
                </p>
                <div className="flex gap-3">
                  <button className="px-4 py-2 border border-[var(--color-glass-border)] rounded-[var(--radius-field)] text-sm font-medium text-[var(--color-ink)] hover:bg-[var(--color-glass-hover)] transition-colors">
                    Exportar datos
                  </button>
                  <button className="px-4 py-2 border border-red-300 dark:border-red-600 rounded-[var(--radius-field)] text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                    Eliminar cuenta
                  </button>
                </div>
              </div>

              <div className="glass-card p-4">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleSignOut}
                  className="w-full py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white font-medium rounded-[var(--radius-field)] transition-colors flex items-center justify-center gap-2"
                >
                  <Loader2 className="h-4 w-4" style={{ display: 'none' }} />
                  Cerrar sesión
                </motion.button>
              </div>
            </motion.div>
          )}
        </div>
      </motion.div>
    </div>
  );
}