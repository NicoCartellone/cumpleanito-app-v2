import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, CheckCircle, Smartphone, Bell, Sparkles, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { supabase } from '@/shared/lib/supabase';
import { useAuthStore } from '@/features/auth/store/authStore';
import { toast } from '@/shared/components/ui/Toast';
import { fadeInUp } from '@/shared/lib/animations';
import { usePushSubscription } from '@/shared/hooks/usePushSubscription';

type Step = 1 | 2 | 3;

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

interface OnboardingMode {
  isNotificationsOnly: boolean;
}

export default function OnboardingPage() {
  const [searchParams] = useSearchParams();
  const mode = searchParams.get('mode');
  const isNotificationsOnly = mode === 'notifications';
  
  const navigate = useNavigate();
  const { profile, updateProfile } = useAuthStore();
  const { subscription, permission, checking, hasActiveSubscription, refresh, setPermission } = usePushSubscription();
  
  const [step, setStep] = useState<Step>(isNotificationsOnly ? 2 : 1);
  const [loading, setLoading] = useState(false);
  const [subscribeStatus, setSubscribeStatus] = useState<string>('');
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const installPromptRef = useRef<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    checkInstalled();
    checkPermission();
    listenInstallPrompt();
    if (!isNotificationsOnly) {
      refresh();
    }
  }, [isNotificationsOnly, refresh]);

  const checkInstalled = () => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches;
    const iOSStandalone = (window.navigator as any).standalone === true;
    const installed = standalone || iOSStandalone;
    setIsInstalled(installed);
    if (installed && !isNotificationsOnly) setStep(2);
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
    // Safety timeout: force loading=false after 20s no matter what
    const safetyTimeout = setTimeout(() => {
      console.warn('[subscribeToPush] Safety timeout triggered');
      setLoading(false);
      setSubscribeStatus('Tiempo agotado - intenta de nuevo');
      toast.error('Tiempo agotado. Intenta de nuevo.');
    }, 20000);

    try {
      setLoading(true);
      setSubscribeStatus('Preparando... (1/5)');
      
      // Step 1: Check service worker support
      if (!('serviceWorker' in navigator)) {
        throw new Error('Service Worker no soportado en este navegador');
      }
      setSubscribeStatus('Service Worker OK (2/5)');

      // Step 2: Ensure the SW is registered, then wait (bounded) for it to activate
      let registration = await navigator.serviceWorker.getRegistration();
      if (!registration) {
        registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      }
      setSubscribeStatus('SW registrado, esperando activación... (3/5)');

      registration = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<never>((_, reject) =>
          setTimeout(
            () =>
              reject(
                new Error(
                  'El service worker no se activó (timeout). Recargá la app e intentá de nuevo.'
                )
              ),
            15000
          )
        ),
      ]);
      setSubscribeStatus('SW listo (3/5)');
      
      // Step 3: Check push support
      if (!registration.pushManager) {
        throw new Error('Push Manager no disponible');
      }
      setSubscribeStatus('Push Manager OK (4/5)');
      
      // Step 4: Check notification permission
      if (Notification.permission !== 'granted') {
        throw new Error('Permiso de notificaciones no concedido');
      }
      setSubscribeStatus('Permiso OK (5/5)');
      
      const vapidKey = import.meta.env.VITE_VAPID_PUBLIC_KEY;
      if (!vapidKey) {
        throw new Error('VAPID key no configurada');
      }
      setSubscribeStatus('Creando suscripción push...');
      
      const pushSubscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      });
      setSubscribeStatus('Suscripción creada ✓');
      
      const {
        data: { session },
      } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error('No hay sesión activa. Inicia sesión de nuevo.');
      }
      setSubscribeStatus('Guardando en servidor...');
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);
      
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
          signal: controller.signal,
        });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Error del servidor (${response.status}): ${errorText}`);
      }
      
      // Success!
      setLoading(false);
      setSubscribeStatus('¡Completado! Redirigiendo...');
      
      if (isNotificationsOnly) {
        toast.success('¡Notificaciones activadas en este dispositivo! 🎉');
        setTimeout(() => {
          window.location.href = '/';
        }, 100);
      } else {
        setStep(3);
      }
    } catch (err) {
      console.error('Push subscribe error:', err);
      const errorMsg = err instanceof Error ? err.message : String(err);
      toast.error('Error: ' + errorMsg);
      setSubscribeStatus('Error: ' + errorMsg);
      setLoading(false);
    } finally {
      clearTimeout(safetyTimeout);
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

  // If notifications only mode, show only steps 2-3
  const displaySteps = isNotificationsOnly 
    ? [{ num: 1, label: 'Notificaciones', icon: Bell, active: true }, { num: 2, label: '¡Listo!', icon: Sparkles }]
    : steps;

  // Skip step 1 if already installed or notifications only mode
  const effectiveStep = isNotificationsOnly 
    ? (step === 2 ? 1 : 2) // map step 2->1, step 3->2 for display
    : step;

  return (
    <div className="min-h-dvh flex flex-col">
      <div className="shell flex-1 flex flex-col items-center justify-center px-4 py-10">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div className="flex items-center justify-between w-full max-w-md">
            {displaySteps.map((s, i) => (
              <div key={s.num} className="flex flex-col items-center relative">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.3, delay: i * 0.1 }}
                  className={`flex items-center justify-center w-10 h-10 rounded-full text-sm font-medium transition-colors ${
                    effectiveStep >= (isNotificationsOnly ? i + 1 : s.num)
                      ? 'bg-[var(--color-primary)] text-white'
                      : 'bg-[var(--color-glass)] text-[var(--color-muted)]'
                  }`}
                >
                  {effectiveStep > (isNotificationsOnly ? i + 1 : s.num) ? <CheckCircle className="h-5 w-5" /> : <s.icon />}
                </motion.div>
                <span
                  className={`mt-1 text-xs font-medium ${effectiveStep >= (isNotificationsOnly ? i + 1 : s.num) ? 'text-[var(--color-primary)]' : 'text-[var(--color-muted)]'}`}
                >
                  {s.label}
                </span>
                {i < displaySteps.length - 1 && (
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: '100%' }}
                    transition={{ duration: 0.3, delay: 0.1 }}
                    className={`absolute left-1/2 top-5 w-full h-1 -translate-x-1/2 ${effectiveStep > (isNotificationsOnly ? i + 1 : s.num) ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-glass)]'}`}
                  />
                )}
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="w-full max-w-md mt-6"
        >
          <div className="glass-card p-8">
            {/* Step 1: Install app (only if not notifications only and not installed) */}
            {!isNotificationsOnly && !isInstalled && step === 1 && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.1 }}
                className="text-center space-y-6"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 200, damping: 15 }}
                  className="w-20 h-20 mx-auto rounded-full bg-[var(--color-primary-light)] dark:bg-[var(--color-primary-dark)/30] flex items-center justify-center"
                >
                  <Smartphone className="h-10 w-10 text-[var(--color-primary)]" />
                </motion.div>
                <div>
                  <h2 className="text-2xl font-bold text-[var(--color-ink)]">Instalá la app</h2>
                  <p className="text-[var(--color-muted)] mt-2">
                    Para recibir recordatorios, necesitás instalar Cumpleañito en tu pantalla de
                    inicio.
                  </p>
                </div>

                {isInstalled ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 200, damping: 15 }}
                    className="text-green-600 dark:text-green-400"
                  >
                    <CheckCircle className="h-12 w-12 mx-auto mb-2" />
                    <p>¡Ya está instalada!</p>
                  </motion.div>
                ) : (
                  <div className="space-y-4">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handleInstall}
                      disabled={!installPromptRef.current || loading}
                      className="w-full py-3 px-4 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white font-medium rounded-[var(--radius-field)] transition-colors disabled:opacity-50 flex items-center justify-center gap-2 mx-auto"
                    >
                      {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
                      {installPromptRef.current
                        ? 'Instalar en pantalla de inicio'
                        : 'Abrí el menú del navegador → "Agregar a pantalla de inicio"'}
                    </motion.button>
                    <p className="text-sm text-[var(--color-muted)]">
                      En iOS: Safari → Compartir → Agregar a pantalla de inicio
                    </p>
                  </div>
                )}

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setStep(2)}
                  className="w-full py-2 px-4 text-[var(--color-primary)] hover:text-[var(--color-primary-dark)] font-medium"
                >
                  Saltar por ahora →
                </motion.button>
              </motion.div>
            )}

            {/* Step 2: Notifications (step 1 in notifications-only mode) */}
            {(step === 2 || (isNotificationsOnly && step === 1)) && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.1 }}
                className="text-center space-y-6"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 200, damping: 15 }}
                  className="w-20 h-20 mx-auto rounded-full bg-[var(--color-primary-light)] dark:bg-[var(--color-primary-dark)/30] flex items-center justify-center"
                >
                  <Bell className="h-10 w-10 text-[var(--color-primary)]" />
                </motion.div>
                <div>
                  <h2 className="text-2xl font-bold text-[var(--color-ink)]">
                    {isNotificationsOnly ? 'Activá recordatorios en este dispositivo' : 'Activá recordatorios'}
                  </h2>
                  <p className="text-[var(--color-muted)] mt-2">
                    Te avisamos 7 días antes, 1 día antes y el día del cumpleaños.
                  </p>
                </div>

                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.1 }}
                  className={`p-4 rounded-[var(--radius-field)] ${permission === 'granted' ? 'bg-green-50 dark:bg-green-900/20 border border-green-200' : 'bg-[var(--color-glass)] border border-[var(--color-glass-border)]'}`}
                >
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <motion.span
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                      className={`w-3 h-3 rounded-full ${permission === 'granted' ? 'bg-green-500' : permission === 'denied' ? 'bg-red-500' : 'bg-[var(--color-muted)]'}`}
                    />
                    <span className="text-sm font-medium">
                      {permission === 'granted'
                        ? 'Activadas ✓'
                        : permission === 'denied'
                          ? 'Bloqueadas'
                          : 'Pendientes'}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--color-muted)]">
                    {permission === 'granted'
                      ? '¡Perfecto! Recibirás notificaciones automáticas.'
                      : permission === 'denied'
                        ? 'Ve a configuración del navegador para permitir notificaciones.'
                        : 'Tocá el botón de abajo para activarlas.'}
                  </p>
                </motion.div>

                {permission !== 'granted' && (
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={requestNotificationPermission}
                    disabled={loading}
                    className="w-full py-3 px-4 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white font-medium rounded-[var(--radius-field)] transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Activar recordatorios'}
                  </motion.button>
                )}

                {permission === 'granted' && !hasActiveSubscription && (
                  <button
                    onClick={subscribeToPush}
                    disabled={loading}
                    className="w-full py-3 px-4 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white font-medium rounded-[var(--radius-field)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Activar notificaciones push'}
                  </button>
                )}

                {(hasActiveSubscription || (permission === 'granted' && !isNotificationsOnly)) && (
                  <button
                    onClick={isNotificationsOnly ? () => navigate('/', { replace: true }) : completeOnboarding}
                    disabled={loading}
                    className="w-full py-3 px-4 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white font-medium rounded-[var(--radius-field)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : (isNotificationsOnly ? 'Volver a la app' : 'Continuar')}
                    {!isNotificationsOnly && <ArrowRight className="h-4 w-4" />}
                  </button>
                )}

                {/* Visual status indicator for subscribe process */}
                {subscribeStatus && (
                  <p className="mt-3 text-sm text-center text-[var(--color-muted)] min-h-[20px]">
                    {subscribeStatus}
                  </p>
                )}

                {isNotificationsOnly && hasActiveSubscription && (
                  <button
                    onClick={() => navigate('/', { replace: true })}
                    className="w-full py-2 px-4 text-[var(--color-primary)] hover:text-[var(--color-primary-dark)] font-medium"
                  >
                    Ya está configurado →
                  </button>
                )}
              </motion.div>
            )}

            {/* Step 3: Complete (only in full onboarding mode) */}
            {!isNotificationsOnly && step === 3 && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.1 }}
                className="text-center space-y-6"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 200, damping: 15 }}
                  className="w-20 h-20 mx-auto rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center"
                >
                  <CheckCircle className="h-10 w-10 text-green-600 dark:text-green-400" />
                </motion.div>
                <div>
                  <h2 className="text-2xl font-bold text-[var(--color-ink)]">¡Todo listo!</h2>
                  <p className="text-[var(--color-muted)] mt-2">
                    Cumpleañito está configurado. Te avisaremos cuando alguien cumpla años.
                  </p>
                </div>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={completeOnboarding}
                  disabled={loading}
                  className="w-full py-3 px-4 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white font-medium rounded-[var(--radius-field)] transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Entrar a la app'}
                  <ArrowRight className="h-4 w-4" />
                </motion.button>
              </motion.div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}