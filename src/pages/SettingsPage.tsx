import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, User, Bell, Shield, Moon, Sun, Camera, Image as ImageIcon } from 'lucide-react';
import { useAuthStore } from '@/features/auth/store/authStore';
import { toast } from '@/shared/components/ui/Toast';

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
  const { profile, updateProfile, signOut, user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'profile' | 'notifications' | 'account'>('profile');
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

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
    <div className="p-4 sm:p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Ajustes</h1>

      {/* Tabs */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 mb-6">
        <nav
          className="flex border-b border-gray-200 dark:border-gray-700"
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
                  ? 'border-purple-600 text-purple-600 dark:text-purple-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="p-6">
          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Avatar
                </label>
                <div className="flex items-center gap-4">
                  <div className="relative w-20 h-20 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden flex items-center justify-center">
                    {avatarPreview || profile?.avatar_url || user?.user_metadata?.avatar_url ? (
                      <img
                        src={
                          avatarPreview || profile?.avatar_url || user?.user_metadata?.avatar_url
                        }
                        alt="Avatar"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-10 h-10 text-gray-400" />
                    )}
                    <label className="absolute bottom-0 right-0 bg-purple-600 text-white p-2 rounded-full hover:bg-purple-700 cursor-pointer transition-colors">
                      <Camera className="w-4 h-4" />
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarChange}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    <p>JPG, PNG hasta 2MB</p>
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="display_name"
                  className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
                >
                  Nombre visible
                </label>
                <input
                  {...register('display_name')}
                  id="display_name"
                  type="text"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="birth_date"
                    className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
                  >
                    Fecha de nacimiento
                  </label>
                  <input
                    {...register('birth_date')}
                    id="birth_date"
                    type="date"
                    max={new Date().toISOString().split('T')[0]}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="timezone"
                    className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
                  >
                    Zona horaria
                  </label>
                  <select
                    {...register('timezone')}
                    id="timezone"
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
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
                className="w-full py-2 px-4 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg transition-colors"
              >
                Guardar cambios
              </button>
            </form>
          )}

          {/* Notifications Tab */}
          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
                <div className="flex items-center gap-3">
                  <Bell className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                  <div>
                    <h3 className="font-medium text-gray-900 dark:text-white">
                      Recordatorios de cumpleaños
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Te avisamos 7 días antes, 1 día antes y el día del cumpleaños
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-5 h-5 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                    defaultChecked
                  />
                  <span className="text-gray-900 dark:text-white">Activar notificaciones push</span>
                </label>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 ml-8">
                  Recibirás notificaciones aunque la app esté cerrada
                </p>
              </div>

              <div className="text-sm text-gray-500 dark:text-gray-400">
                <p className="mb-1">Próximamente:</p>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>Personalizar por tipo de relación (Familia, Amigos, Trabajo...)</li>
                  <li>Elegir días específicos (14, 7, 3, 1, 0 días antes)</li>
                  <li>Notificaciones de recordatorios de regalos</li>
                </ul>
              </div>
            </div>
          )}

          {/* Account Tab */}
          {activeTab === 'account' && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                <h3 className="font-medium text-gray-900 dark:text-white mb-2">Apariencia</h3>
                <div className="flex items-center gap-3">
                  <Sun className="w-5 h-5 text-yellow-500" />
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="theme"
                      className="w-4 h-4 text-purple-600"
                      defaultChecked
                    />
                    Sistema (automático)
                  </label>
                </div>
                <div className="flex items-center gap-3 mt-2">
                  <Moon className="w-5 h-5 text-purple-500" />
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="theme" className="w-4 h-4 text-purple-600" />
                    Oscuro
                  </label>
                </div>
                <div className="flex items-center gap-3 mt-2">
                  <Sun className="w-5 h-5 text-yellow-500" />
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="theme" className="w-4 h-4 text-purple-600" />
                    Claro
                  </label>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                <h3 className="font-medium text-gray-900 dark:text-white mb-2">Datos</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
                  Tus datos son tuyos. Podés exportarlos o eliminarlos cuando quieras.
                </p>
                <div className="flex gap-3">
                  <button className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    Exportar datos
                  </button>
                  <button className="px-4 py-2 border border-red-300 dark:border-red-600 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                    Eliminar cuenta
                  </button>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                <button
                  onClick={handleSignOut}
                  className="w-full py-2 px-4 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  <Loader2 className="w-4 h-4" style={{ display: 'none' }} />
                  Cerrar sesión
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
