export function whatsappUrl(person: { name: string; whatsapp?: string }): string | null {
  if (!person.whatsapp) return null;
  const message = encodeURIComponent(
    `¡Feliz cumpleaños, ${person.name}! 🎉🎂 Que tengas un excelente día 🎁`
  );
  return `https://wa.me/${person.whatsapp}?text=${message}`;
}

export function instagramUrl(username: string): string {
  return `https://instagram.com/${username.replace('@', '')}`;
}
