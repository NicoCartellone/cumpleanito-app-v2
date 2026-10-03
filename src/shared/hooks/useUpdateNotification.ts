import { useState, useEffect, useRef, useCallback } from 'react'

interface UseUpdateNotificationOptions {
  onUpdate?: () => void
  checkInterval?: number
}

interface UseUpdateNotificationReturn {
  show: boolean
  updateAvailable: boolean
  updating: boolean
  handleDismiss: () => void
  handleUpdate: () => Promise<void>
}

export function useUpdateNotification({
  onUpdate,
  checkInterval = 60000,
}: UseUpdateNotificationOptions): UseUpdateNotificationReturn {
  const [show, setShow] = useState(false)
  const [updateAvailable, setUpdateAvailable] = useState(false)
  const [updating, setUpdating] = useState(false)
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const refreshingRef = useRef(true)

  const checkForUpdate = useCallback(async () => {
    if (!('serviceWorker' in navigator)) return
    try {
      const registration = await navigator.serviceWorker.ready
      await registration.update()
    } catch (err) {
      console.warn('SW update check failed:', err)
    }
  }, [])

  const handleControllerChange = useCallback(() => {
    if (refreshingRef.current) return
    refreshingRef.current = true
    window.location.reload()
  }, [])

  // Initialize Service Worker - no cleanup function to avoid parser issues
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return

    let mounted = true

    const checkForUpdate = async () => {
      if (!mounted) return
      try {
        const registration = await navigator.serviceWorker.ready
        await registration.update()
      } catch (err) {
        console.warn('SW update check failed:', err)
      }
    }

    const initSW = async () => {
      const reg = await navigator.serviceWorker.ready
      registrationRef.current = reg

      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing
        if (newWorker) {
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              setUpdateAvailable(true)
              setShow(true)
            }
          })
        })

        checkForUpdate()

        const interval = setInterval(checkForUpdate, checkInterval)
        intervalRef.current = interval

        navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange)
      }

      initSW()
    }, [checkInterval])

  // Cleanup effect - separate to avoid parser issues
  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange)
    }
  }, [handleControllerChange])

  const checkForUpdate = useCallback(async () => {
    if (!('serviceWorker' in navigator)) return
    try {
      const registration = await navigator.serviceWorker.ready
      await registration.update()
    } catch (err) {
      console.warn('SW update check failed:', err)
    }
  }, [])

  const handleControllerChange = useCallback(() => {
    if (refreshingRef.current) return
    refreshingRef.current = true
    window.location.reload()
  }, [])

  const handleUpdate = useCallback(async () => {
    if (!registrationRef.current?.waiting) return

    setUpdating(true)
    try {
      registrationRef.current.waiting.postMessage({ type: 'SKIP_WAITING' })
      onUpdate?.()
    } catch (err) {
      console.error('Update failed:', err)
      setUpdating(false)
    }
  }, [onUpdate])

  const handleDismiss = useCallback(() => {
    setShow(false)
    sessionStorage.setItem('update-dismissed', 'true')
  }, [])

  return {
    show,
    updateAvailable,
    updating,
    handleDismiss,
    handleUpdate,
  }
}