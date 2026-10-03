import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Download,
  X,
  Smartphone,
  AlertCircle,
  CheckCircle,
  ArrowRight,
  Loader2,
} from 'lucide-react';

interface InstallPromptProps {
  onInstall?: () => void;
  onDismiss?: () => void;
  autoShow?: boolean;
}

export function PWAInstallPrompt({ onInstall, onDismiss, autoShow = true }: InstallPromptProps) {
  const [show, setShow] = useState(false);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const dismissCountRef = useRef(0);

  useEffect(() => {
    // Detect platform
    const ua = navigator.userAgent;
    const iOS = /iPad|iPhone|iPod/.test(ua);
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as any).standalone === true;

    setIsIOS(iOS);
    setIsStandalone(standalone);

    // Already installed
    if (standalone) {
      return;
    }

    // Listen for beforeinstallprompt (Android/Chrome/Edge)
    const handleBeforeInstallPrompt = (e: BeforeInstallPromptEvent) => {
      e.preventDefault();
      deferredPromptRef.current = e;
      setIsInstallable(true);
      if (autoShow) setShow(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Check if already dismissed too many times
    const dismissed = parseInt(localStorage.getItem('pwa-dismiss-count') || '0');
    dismissCountRef.current = dismissed;

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, [autoShow]);

  // Show prompt after delay if installable and not dismissed too many times
  useEffect(() => {
    if (!isInstallable || isStandalone || dismissCountRef.current >= 3) return;

    const timer = setTimeout(() => {
      setShow(true);
    }, 10000); // Show after 10 seconds

    return () => clearTimeout(timer);
  }, [isInstallable, isStandalone]);

  const handleInstall = async () => {
    const prompt = deferredPromptRef.current;
    if (!prompt) return;

    try {
      await prompt.prompt();
      const { outcome } = await prompt.userChoice;
      if (outcome === 'accepted') {
        deferredPromptRef.current = null;
        setIsInstallable(false);
        setShow(false);
        onInstall?.();
      }
    } catch (err) {
      console.error('Install failed:', err);
    }
  };

  const handleDismiss = () => {
    const count = dismissCountRef.current + 1;
    dismissCountRef.current = count;
    localStorage.setItem('pwa-dismiss-count', count.toString());
    setShow(false);
    onDismiss?.();
  };

  const handleSmartDismiss = () => {
    // Don't show again for 7 days
    localStorage.setItem('pwa-dismiss-until', (Date.now() + 7 * 24 * 60 * 60 * 1000).toString());
    setShow(false);
    onDismiss?.();
  };

  // Check if we should respect long-term dismiss
  useEffect(() => {
    const dismissUntil = localStorage.getItem('pwa-dismiss-until');
    if (dismissUntil && Date.now() < parseInt(dismissUntil)) {
      setShow(false);
    }
  }, []);

  if (!show || isStandalone) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -20, scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        className="fixed bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-auto sm:w-96 z-50"
      >
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          {/* Header */}
          <div className="flex items-start justify-between p-4 border-b border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-3">
              <motion.div
                whileHover={{ scale: 1.1, rotate: 5 }}
                className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center"
              >
                <Download className="w-6 h-6 text-white" />
              </motion.div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">
                  Instalar Cumpleanito
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {isIOS
                    ? 'Agregá la app a tu pantalla de inicio'
                    : 'Instalá la app para acceso rápido y notificaciones'}
                </p>
              </div>
            </div>
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={handleSmartDismiss}
              className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
              aria-label="Descartar"
            >
              <X className="w-5 h-5" />
            </motion.button>
          </div>

          {/* Benefits */}
          <div className="px-4 py-3 space-y-2 border-b border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
              <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
              <span>Funciona sin conexión</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
              <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
              <span>Notificaciones de cumpleaños</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
              <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
              <span>Acceso rápido desde pantalla de inicio</span>
            </div>
          </div>

          {/* iOS Instructions */}
          {isIOS && !isStandalone && (
            <div className="px-4 py-3 bg-purple-50 dark:bg-purple-900/20 border-t border-gray-100 dark:border-gray-700">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-purple-600 dark:text-purple-400 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-purple-800 dark:text-purple-300">
                  <p className="font-medium mb-1">En iOS (Safari):</p>
                  <ol className="list-decimal list-inside space-y-1">
                    <li>
                      Tocá el botón <strong>Compartir</strong> (cuadrado con flecha arriba)
                    </li>
                    <li>
                      Deslizá hacia abajo y tocá <strong>"Agregar a pantalla de inicio"</strong>
                    </li>
                    <li>
                      Tocá <strong>"Agregar"</strong> en la esquina superior derecha
                    </li>
                  </ol>
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="p-4 flex flex-col sm:flex-row gap-3">
            {isIOS ? (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleSmartDismiss}
                className="flex-1 py-3 px-4 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 font-medium rounded-xl transition-colors"
              >
                Entendido, lo haré después
              </motion.button>
            ) : (
              <>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleDismiss}
                  className="flex-1 py-3 px-4 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-xl transition-colors hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  Ahora no
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleInstall}
                  className="flex-1 py-3 px-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-medium rounded-xl transition-colors shadow-lg hover:shadow-xl"
                >
                  <span className="flex items-center justify-center gap-2">
                    <Download className="w-4 h-4" />
                    Instalar app
                  </span>
                </motion.button>
              </>
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

// Hook for manual trigger
export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstallable, setIsInstallable] = useState(false);

  useEffect(() => {
    const handler = (e: BeforeInstallPromptEvent) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
      setIsInstallable(false);
      return true;
    }
    return false;
  };

  return { isInstallable, install, deferredPrompt };
}
