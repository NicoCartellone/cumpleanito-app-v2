import { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { useAuthStore } from './features/auth/store/authStore';
import { PWAInstallPrompt } from './shared/components/ui/PWAInstallPrompt';
import { UpdateNotification } from './shared/components/ui/UpdateNotification';

function App() {
  const initializeAuth = useAuthStore((s) => s.initializeAuth);

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  return (
    <>
      <RouterProvider router={router} />
      <PWAInstallPrompt autoShow={true} />
      <UpdateNotification checkInterval={60000} />
    </>
  );
}

import { router } from './router';

export default App;
