import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { RefreshCw, X, AlertCircle, CheckCircle, Loader2 } from 'lucide-react'

interface UpdateNotificationProps {
  onUpdate?: () => void
  checkInterval?: number
}

export function UpdateNotification({ onUpdate, checkInterval = 60000 }: UpdateNotificationProps) {
  const [show, setShow] = useState(false)
  const [updateAvailable, setUpdateAvailable] = useState(false)
  const [updating, setUpdating] = useState(false)
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null)

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return

    navigator.serviceWorker.ready.then((registration) => {
      registrationRef.current = registration

      // Check for updates periodically
      const checkForUpdate = async () => {
        try {
          await registration.update()
        } catch (err) {
          console.warn('SW update check failed:', err)
        }
      }

      // Listen for controller change (new SW activated)
      let refreshing = false
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (refreshing) return
        refreshing = true
        window.location.reload()
      })

      // Listen for updatefound
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing
        if (newWorker) {
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              setUpdateAvailable(true)
              setShow(true)
            }
          })
        })
      })

      // Initial check
      checkForUpdate()

      // Periodic checks
      const interval = setInterval(checkForUpdate, checkInterval)

      return () => {
        clearInterval(interval)
      }
    })
  }, [checkInterval])

  const handleUpdate = async () => {
    if (!registrationRef.current?.waiting) return

    setUpdating(true)
    try {
      // Tell waiting SW to skip waiting
      registrationRef.current.waiting.postMessage({ type: 'SKIP_WAITING' })
      onUpdate?.()
    } catch (err) {
      console.error('Update failed:', err)
      setUpdating(false)
    }
  }

  const handleDismiss = () => {
    setShow(false)
    // Don't show again for this session
    sessionStorage.setItem('update-dismissed', 'true')
  }

  if (!updateAvailable || !show) return null

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -20, scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        className="fixed top-4 left-4 right-4 sm:top-6 sm:left-6 sm:right-auto sm:w-96 z-50"
      >
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="flex items-start justify-between p-4 border-b border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-3">
              <motion.div
                animate={{ rotate: updating ? 360 : 0 }}
                transition={{ duration: 1, repeat: updating ? Infinity : 0, ease: 'linear' }}
                className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center"
              >
                <RefreshCw className="w-6 h-6 text-white" />
              </motion.div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">Actualización disponible</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Hay una nueva versión de Cumpleanito lista para usar
                </p>
              </div>
            </div>
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => setShow(false)}
              className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
              aria-label="Descartar"
            >
              <X className="w-5 h-5" />
            </motion.button>
          </div>

          <div className="px-4 py-3 space-y-2 border-b border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
              <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
              <span>Nuevas funciones y mejoras</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
              <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
              <span>Correcciones de errores</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
              <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
              <span>Mejoras de rendimiento</span>
            </div>
          </div>

          <div className="p-4 flex flex-col sm:flex-row gap-3">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleDismiss}
              disabled={updating}
              className="flex-1 py-3 px-4 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-xl transition-colors hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50"
            >
              Ahora no
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleUpdate}
              disabled={updating}
              className="flex-1 py-3 px-4 bg-gradient-to-r from-blue-600 to-cyan-600 text-white font-medium rounded-xl transition-colors shadow-lg hover:shadow-xl disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {updating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Actualizando...
                </>
              ) : (
                <>
                  <span className="flex items-center justify-center gap-2">
                    <RefreshCw className="w-4 h-4" />
                    Actualizar ahora
                  </span>
                </>
              )}
            </motion.button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  )
}