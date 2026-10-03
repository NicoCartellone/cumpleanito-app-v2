import { useState, useEffect, useCallback } from 'react';
import { toast } from './Toast';

interface OfflineAction {
  id: string;
  type: 'create' | 'update' | 'delete';
  endpoint: string;
  data: any;
  timestamp: number;
  retries: number;
}

const STORAGE_KEY = 'cumpleanito-offline-queue';
const MAX_RETRIES = 3;
const RETRY_DELAY = 5000; // 5 seconds

export function useOfflineQueue() {
  const [queue, setQueue] = useState<OfflineAction[]>([]);
  const [isOnline, setIsOnline] = useState(true);
  const [processing, setProcessing] = useState(false);

  // Load queue from localStorage
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setQueue(JSON.parse(stored));
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
  }, []);

  // Save queue to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  }, [queue]);

  // Monitor online/offline status
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      processQueue();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    setIsOnline(navigator.onLine);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Add action to queue
  const enqueue = useCallback(
    (action: Omit<OfflineAction, 'id' | 'timestamp' | 'retries'>) => {
      const newAction: OfflineAction = {
        ...action,
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        timestamp: Date.now(),
        retries: 0,
      };
      setQueue((prev) => [...prev, newAction]);

      // Try to process immediately if online
      if (isOnline) {
        processQueue();
      }
    },
    [isOnline]
  );

  // Process queue
  const processQueue = useCallback(async () => {
    if (processing || !isOnline || queue.length === 0) return;

    setProcessing(true);

    for (const action of queue) {
      if (action.retries >= MAX_RETRIES) {
        // Max retries reached, remove from queue
        setQueue((prev) => prev.filter((a) => a.id !== action.id));
        toast.error(
          `Acción fallida tras ${MAX_RETRIES} intentos: ${action.type} ${action.endpoint}`
        );
        continue;
      }

      try {
        const response = await fetch(action.endpoint, {
          method: action.type === 'create' ? 'POST' : action.type === 'update' ? 'PUT' : 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            // Add auth headers if needed
          },
          body: action.data ? JSON.stringify(action.data) : undefined,
        });

        if (response.ok) {
          // Success - remove from queue
          setQueue((prev) => prev.filter((a) => a.id !== action.id));
        } else {
          // Failed - increment retries
          setQueue((prev) =>
            prev.map((a) => (a.id === action.id ? { ...a, retries: a.retries + 1 } : a))
          );
        }
      } catch (err) {
        // Network error - increment retries
        setQueue((prev) =>
          prev.map((a) => (a.id === action.id ? { ...a, retries: a.retries + 1 } : a))
        );
      }
    }

    setProcessing(false);
  }, [processing, isOnline, queue]);

  // Clear queue
  const clearQueue = useCallback(() => {
    setQueue([]);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  // Get pending count
  const pendingCount = queue.length;

  return {
    queue,
    isOnline,
    processing,
    pendingCount,
    enqueue,
    processQueue,
    clearQueue,
  };
}

// Hook for specific offline mutations
export function useOfflineMutation() {
  const { enqueue, isOnline } = useOfflineQueue();

  const mutate = useCallback(
    async (type: 'create' | 'update' | 'delete', endpoint: string, data?: any) => {
      if (isOnline) {
        // Try online first
        try {
          const response = await fetch(endpoint, {
            method: type === 'create' ? 'POST' : type === 'update' ? 'PUT' : 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: data ? JSON.stringify(data) : undefined,
          });
          if (response.ok) return { success: true };
        } catch {
          // Fall through to offline queue
        }
      }

      // Queue for later
      enqueue({ type, endpoint, data });
      return { success: true, offline: true };
    },
    [enqueue, isOnline]
  );

  return { mutate, isOnline };
}
