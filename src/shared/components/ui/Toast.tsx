import { toast as hotToast, Toaster } from 'react-hot-toast';

// Re-export Toaster for App
export { Toaster };

// Wrapper to maintain our API
export const toast = {
  success: (message: string) => hotToast.success(message, { duration: 4000 }),
  error: (message: string) => hotToast.error(message, { duration: 5000 }),
  info: (message: string) => hotToast(message, { icon: 'ℹ️', duration: 4000 }),
  warning: (message: string) => hotToast(message, { icon: '⚠️', duration: 4000 }),
  dismiss: (id: string) => hotToast.dismiss(id),
};

// ToastProvider just renders the Toaster
export function ToastProvider({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Toaster
        position="bottom-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: 'var(--toast-bg, #fff)',
            color: 'var(--toast-color, #111)',
            border: '1px solid var(--toast-border, #e5e7eb)',
            borderRadius: '0.75rem',
            padding: '1rem',
            boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
          },
          success: {
            iconTheme: {
              primary: '#10b981',
              secondary: '#fff',
            },
          },
          error: {
            iconTheme: {
              primary: '#ef4444',
              secondary: '#fff',
            },
          },
        }}
      />
    </>
  );
}
