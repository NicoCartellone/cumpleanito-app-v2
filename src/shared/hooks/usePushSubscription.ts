import { useState, useEffect } from 'react';

export function usePushSubscription() {
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    checkSubscription();
  }, []);

  const checkSubscription = async () => {
    if (!('serviceWorker' in navigator) || !('Notification' in window)) {
      setChecking(false);
      return;
    }

    try {
      const perm = Notification.permission;
      setPermission(perm);

      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      setSubscription(sub);
    } catch (err) {
      console.warn('[push] check failed', err);
    } finally {
      setChecking(false);
    }
  };

  const hasActiveSubscription = () => {
    return subscription !== null && permission === 'granted';
  };

  return {
    subscription,
    permission,
    checking,
    hasActiveSubscription: hasActiveSubscription(),
    refresh: checkSubscription,
    setPermission,
  };
}