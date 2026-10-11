import { useCallback, useEffect, useRef, useState } from 'react'

interface UseUpdateNotificationOptions {
  onUpdate?: () => void
  checkInterval?: number
}

export function useUpdateNotification({
  onUpdate,
  checkInterval = 60000,
}: UseUpdateNotificationOptions) {
  const [show, setShow] = useState(false)
  const [updateAvailable, setUpdateAvailable] = useState(false)
  const [updating, setUpdating] = useState(false)

  const registrationRef = useRef<ServiceWorkerRegistration | null>(null)
  const refreshingRef = useRef(true)

  const checkForUpdate = useCallback(async () => {
    if (!('serviceWorker' in navigator)) return
    try {
      const reg = await navigator.serviceWorker.getRegistration()
      await reg?.update()
    } catch (err) {
      console.warn('[update] check failed', err)
    }
  }, [])

  const handleControllerChange = useCallback(() => {
    if (refreshingRef.current) return
    refreshingRef.current = true
    window.location.reload()
  }, [])

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return

    let intervalId: ReturnType<typeof setInterval> | undefined

    const handleUpdateFound = (reg: ServiceWorkerRegistration) => {
      const installing = reg.installing
      if (!installing) return
      installing.addEventListener('statechange', () => {
        if (installing.state === 'installed' && navigator.serviceWorker.controller) {
          setUpdateAvailable(true)
          setShow(true)
        }
      })
    }

    const init = async () => {
      const reg = await navigator.serviceWorker.ready
      registrationRef.current = reg
      reg.addEventListener('updatefound', () => handleUpdateFound(reg))
      await reg.update()
      intervalId = setInterval(() => void checkForUpdate(), checkInterval)
    }

    void init()
    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange)

    // iOS Safari: force update check when app comes to foreground
    const handleVisibilityChange = () => {
      if (!document.hidden) void checkForUpdate()
    }
    const handleFocus = () => void checkForUpdate()

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('focus', handleFocus)

    return () => {
      if (intervalId) clearInterval(intervalId)
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('focus', handleFocus)
    }
  }, [checkForUpdate, checkInterval, handleControllerChange])

  const handleUpdate = useCallback(async () => {
    const waiting = registrationRef.current?.waiting
    if (!waiting) return
    setUpdating(true)
    waiting.postMessage({ type: 'SKIP_WAITING' })
    onUpdate?.()
  }, [onUpdate])

  const handleDismiss = useCallback(() => {
    setShow(false)
  }, [])

  return { show, updateAvailable, updating, handleDismiss, handleUpdate }
}