import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, CheckCircle, Smartphone, Bell, Sparkles, ArrowRight } from 'lucide-react';
import { supabase } from '@/shared/lib/supabase';
import { useAuthStore } from '@/features/auth/store/authStore';
import { toast } from '@/shared/components/ui/Toast';

type Step = 1 | 2 | 3;

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function OnboardingPage() {
  const navigate = useNavigate();
  const { profile, updateProfile } = useAuthStore();
  const [step, setStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const installPromptRef = useRef<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    checkInstalled();
    checkPermission();
    listenInstallPrompt();
  }, []);

  const checkInstalled = () => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches;
    const iOSStandalone = (window.navigator as any).standalone === true;
    const installed = standalone || iOSStandalone;
    setIsInstalled(installed);
    if (installed) setStep(2);
  };

  const checkPermission = () => {
    if ('Notification' in window) {
      setPermission(Notification.permission);
    }
  };

  const listenInstallPrompt = () => {
    const handler = (e: Event) => {
      e.preventDefault();
      installPromptRef.current = e as BeforeInstallPromptEvent;
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  };

  const handleInstall = async () => {
    if (!installPromptRef.current) return;
    await installPromptRef.current.prompt();
    const { outcome } = await installPromptRef.current.userChoice;
    if (outcome === 'accepted') {
      installPromptRef.current = null;
      setInstallPrompt(null);
      setIsInstalled(true);
      setTimeout(() => setStep(2), 500);
    }
  };

  const requestNotificationPermission = async () => {
    if (!('Notification' in window)) {
      toast.error('Tu navegador no soporta notificaciones');
      return;
    }

    const perm = await Notification.requestPermission();
    setPermission(perm);

    if (perm === 'granted') {
      await subscribeToPush();
    } else if (perm === 'denied') {
      toast.error('Notificaciones bloqueadas. Activalas en la configuración del navegador.');
    }
  };

  const urlBase64ToUint8Array = (base64String: string) => {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(base64);
    return Uint8Array.from({ length: raw.length }, (_, i) => raw.charCodeAt(i));
  };

  const subscribeToPush = async () => {
    try {
      setLoading(true);
      const registration = await navigator.serviceWorker.ready;
      const vapidKey = import.meta.env.VITE_VAPID_PUBLIC_KEY;

      const pushSubscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      });

      setSubscription(pushSubscription);

      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session) {
        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/subscribe-push`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${session.access_token}`,
            },
            body: JSON.stringify({
              endpoint: pushSubscription.endpoint,
              keys: {
                p256dh: btoa(
                  String.fromCharCode(...new Uint8Array(pushSubscription.getKey('p256dh')!))
                ),
                auth: btoa(
                  String.fromCharCode(...new Uint8Array(pushSubscription.getKey('auth')!))
                ),
              },
              user_agent: navigator.userAgent,
            }),
          }
        );

        if (!response.ok) throw new Error('Error guardando suscripción');
      }

      setStep(3);
    } catch (err) {
      console.error('Push subscribe error:', err);
      toast.error('Error activando notificaciones');
    } finally {
      setLoading(false);
    }
  };

  const completeOnboarding = async () => {
    try {
      setLoading(true);
      await updateProfile({ onboarding_completed: true });
      toast.success('¡Todo listo! 🎉');
      navigate('/');
    } catch (err) {
      console.error('Onboarding complete error:', err);
      toast.error('Error completando configuración');
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    { num: 1, label: 'Instalar app', icon: Smartphone },
    { num: 2, label: 'Notificaciones', icon: Bell },
    { num: 3, label: '¡Listo!', icon: Sparkles },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 to-pink-50 dark:from-gray-900 dark:to-gray-800">
      <div className="max-w-md mx-auto px-4 py-6">
        <div className="flex items-center justify-between">
          {steps.map((s, i) => (
            <div key={s.num} className="flex flex-col items-center relative">
              <div
                className={`flex items-center justify-center w-10 h-10 rounded-full text-sm font-medium transition-colors ${
                  step >= s.num
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-500'
                }`}
              >
                {step > s.num ? <CheckCircle className="w-5 h-5" /> : <s.icon />}
              </div>
              <span
                className={`mt-1 text-xs font-medium ${step >= s.num ? 'text-purple-600' : 'text-gray-400'}`}
              >
                {s.label}
              </span>
              {i < steps.length - 1 && (
                <div
                  className={`absolute left-1/2 top-5 w-full h-1 -translate-x-1/2 ${step > i ? 'bg-purple-600' : 'bg-gray-200 dark:bg-gray-700'}`}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 pb-12">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
          {step === 1 && (
            <div className="text-center space-y-6">
              <div className="w-20 h-20 mx-auto rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                <Smartphone className="w-10 h-10 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Instalá la app</h2>
                <p className="text-gray-600 dark:text-gray-400 mt-2">
                  Para recibir recordatorios, necesitás instalar Cumpleañito en tu pantalla de
                  inicio.
                </p>
              </div>

              {isInstalled ? (
                <div className="text-green-600 dark:text-green-400">
                  <CheckCircle className="w-12 h-12 mx-auto mb-2" />
                  <p>¡Ya está instalada!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <button
                    onClick={handleInstall}
                    disabled={!installPromptRef.current || loading}
                    className="w-full py-3 px-4 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2 mx-auto"
                  >
                    {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
                    {installPromptRef.current
                      ? 'Instalar en pantalla de inicio'
                      : 'Abrí el menú del navegador → "Agregar a pantalla de inicio"'}
                  </button>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    En iOS: Safari → Compartir → Agregar a pantalla de inicio
                  </p>
                </div>
              )}

              <button
                onClick={() => setStep(2)}
                className="w-full py-2 px-4 text-purple-600 hover:text-purple-500 font-medium"
              >
                Saltar por ahora →
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="text-center space-y-6">
              <div className="w-20 h-20 mx-auto rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                <Bell className="w-10 h-10 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Activá recordatorios
                </h2>
                <p className="text-gray-600 dark:text-gray-400 mt-2">
                  Te avisamos 7 días antes, 1 día antes y el día del cumpleaños.
                </p>
              </div>

              <div
                className={`p-4 rounded-lg ${permission === 'granted' ? 'bg-green-50 dark:bg-green-900/20 border border-green-200' : 'bg-gray-50 dark:bg-gray-700 border border-gray-200'}`}
              >
                <div className="flex items-center justify-center gap-2 mb-2">
                  <span
                    className={`w-3 h-3 rounded-full ${permission === 'granted' ? 'bg-green-500' : permission === 'denied' ? 'bg-red-500' : 'bg-gray-400'}`}
                  />
                  <span className="text-sm font-medium">
                    {permission === 'granted'
                      ? 'Activadas ✓'
                      : permission === 'denied'
                        ? 'Bloqueadas'
                        : 'Pendientes'}
                  </span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {permission === 'granted'
                    ? '¡Perfecto! Recibirás notificaciones automáticas.'
                    : permission === 'denied'
                      ? 'Ve a configuración del navegador para permitir notificaciones.'
                      : 'Tocá el botón de abajo para activarlas.'}
                </p>
              </div>

              {permission !== 'granted' && (
                <button
                  onClick={requestNotificationPermission}
                  disabled={loading}
                  className="w-full py-3 px-4 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Activar recordatorios'}
                </button>
              )}

              {permission === 'granted' && (
                <button
                  onClick={() => setStep(3)}
                  className="w-full py-3 px-4 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  Continuar <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="text-center space-y-6">
              <div className="w-20 h-20 mx-auto rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <CheckCircle className="w-10 h-10 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">¡Todo listo!</h2>
                <p className="text-gray-600 dark:text-gray-400 mt-2">
                  Cumpleañito está configurado. Te avisaremos cuando alguien cumpla años.
                </p>
              </div>

              <button
                onClick={completeOnboarding}
                disabled={loading}
                className="w-full py-3 px-4 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Entrar a la app'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
