import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, CheckCircle, AlertCircle } from 'lucide-react';

import { supabase } from '@/shared/lib/supabase';
import { useAuthStore } from '@/features/auth/store/authStore';
import { useToast } from '@/hooks/useToast';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export function AuthCallbackPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { refreshProfile } = useAuthStore();
  const { toast } = useToast();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const handleCallback = async () => {
      const code = searchParams.get('code');
      const error = searchParams.get('error');
      const errorDescription = searchParams.get('error_description');

      if (error) {
        setErrorMessage(errorDescription || 'Error en la autenticación');
        setStatus('error');
        toast({
          title: 'Error',
          description: errorDescription || 'Error en la autenticación',
          variant: 'destructive',
        });
        return;
      }

      if (code) {
        try {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) {
            setErrorMessage(exchangeError.message);
            setStatus('error');
            toast({ title: 'Error', description: exchangeError.message, variant: 'destructive' });
            return;
          }

          // Wait a bit for auth state to propagate, then refresh profile
          await new Promise((resolve) => setTimeout(resolve, 500));
          await refreshProfile();

          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (user) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('onboarding_completed')
              .eq('id', user.id)
              .single();

            if (profile?.onboarding_completed) {
              navigate('/');
            } else {
              navigate('/onboarding');
            }
          } else {
            navigate('/onboarding');
          }
          setStatus('success');
        } catch (err) {
          setErrorMessage('Error inesperado al procesar la autenticación');
          setStatus('error');
          toast({ title: 'Error', description: 'Error inesperado', variant: 'destructive' });
        }
      } else {
        setErrorMessage('Código de autenticación no encontrado');
        setStatus('error');
        toast({ title: 'Error', description: 'Código no encontrado', variant: 'destructive' });
      }
    };

    handleCallback();
  }, [searchParams, navigate, refreshProfile, toast]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-4">
        <Card className="w-full max-w-md text-center">
          <CardContent className="py-12">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
            <p className="mt-4 text-muted-foreground">Completando autenticación...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-4">
        <Card className="w-full max-w-md text-center">
          <CardContent className="py-12">
            <AlertCircle className="mx-auto h-8 w-8 text-destructive" />
            <h2 className="mt-4 text-lg font-semibold">Error de autenticación</h2>
            <p className="mt-2 text-sm text-muted-foreground">{errorMessage}</p>
            <Button variant="outline" className="mt-6" onClick={() => navigate('/auth/login')}>
              Volver al login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-4">
      <Card className="w-full max-w-md text-center">
        <CardContent className="py-12">
          <CheckCircle className="mx-auto h-8 w-8 text-green-500" />
          <h2 className="mt-4 text-lg font-semibold">¡Autenticación exitosa!</h2>
          <p className="mt-2 text-sm text-muted-foreground">Redirigiendo...</p>
        </CardContent>
      </Card>
    </div>
  );
}
