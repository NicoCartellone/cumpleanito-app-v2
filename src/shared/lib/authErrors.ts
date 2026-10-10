export function mapAuthErrorToSpanish(message: string): string {
  const errorMap: Record<string, string> = {
    'Invalid login credentials': 'Credenciales inválidas. Verificá email y contraseña.',
    'Email not confirmed': 'El email no está confirmado. Revisá tu bandeja de entrada.',
    'Email address': 'El email ingresado no es válido.',
    'Invalid email': 'El email ingresado no es válido.',
    'Password should be at least 6 characters': 'La contraseña debe tener al menos 6 caracteres.',
    'Weak password': 'La contraseña es muy débil. Usá al menos 8 caracteres con letras y números.',
    'User already registered': 'Ya existe una cuenta con este email.',
    'Email rate limit exceeded': 'Demasiados intentos. Esperá unos minutos e intentá de nuevo.',
    'Signup disabled': 'El registro está deshabilitado temporalmente.',
    'Unable to validate email address': 'No se pudo validar el email. Intentá con otro.',
    'Invalid email or password': 'Email o contraseña incorrectos.',
    'User not found': 'No existe una cuenta con este email.',
    'Wrong password': 'Contraseña incorrecta.',
    'Too many requests': 'Demasiadas solicitudes. Esperá un momento e intentá de nuevo.',
    'Network error': 'Error de conexión. Verificá tu internet e intentá de nuevo.',
    'Invalid API key': 'Error de configuración. Contactá al administrador.',
  };

  for (const [key, value] of Object.entries(errorMap)) {
    if (message.toLowerCase().includes(key.toLowerCase())) {
      return value;
    }
  }

  return message;
}