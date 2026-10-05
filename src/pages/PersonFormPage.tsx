import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, X, Camera } from 'lucide-react';
import { usePeopleStore } from '@/features/people/store/peopleStore';
import { useGroupsStore } from '@/features/groups/store/groupsStore';
import { supabase } from '@/shared/lib/supabase';
import { toast } from '@/shared/components/ui/Toast';
import { motion } from 'framer-motion';
import { fadeInUp } from '@/shared/lib/animations';

const personSchema = z.object({
  name: z.string().min(2, 'Nombre muy corto'),
  birth_day: z.number().min(1).max(31),
  birth_month: z.number().min(1).max(12),
  birth_year: z.number().min(1900).max(new Date().getFullYear()).optional().nullable(),
  relationship_type: z.enum(['family', 'friend', 'work', 'acquaintance', 'partner', 'other']),
  whatsapp: z.string().optional(),
  instagram: z.string().optional(),
  notes: z.string().optional(),
  group_ids: z.array(z.string()).optional(),
  photo: z.instanceof(File).optional().nullable(),
});

type PersonForm = z.infer<typeof personSchema>;

const RELATIONSHIPS = [
  { value: 'family', label: '👨‍👩‍👧 Familia' },
  { value: 'friend', label: '👫 Amigos' },
  { value: 'work', label: '💼 Trabajo' },
  { value: 'acquaintance', label: '🤝 Conocidos' },
  { value: 'partner', label: '❤️ Pareja' },
  { value: 'other', label: '📦 Otro' },
];

const MONTHS = [
  { value: 1, label: 'Enero' },
  { value: 2, label: 'Febrero' },
  { value: 3, label: 'Marzo' },
  { value: 4, label: 'Abril' },
  { value: 5, label: 'Mayo' },
  { value: 6, label: 'Junio' },
  { value: 7, label: 'Julio' },
  { value: 8, label: 'Agosto' },
  { value: 9, label: 'Septiembre' },
  { value: 10, label: 'Octubre' },
  { value: 11, label: 'Noviembre' },
  { value: 12, label: 'Diciembre' },
];

async function uploadPhoto(file: File): Promise<string | null> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error('Usuario no autenticado');

    const fileExt = file.name.split('.').pop();
    const fileName = `${user.id}/${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage.from('avatars').upload(fileName, file, {
      cacheControl: '3600',
      upsert: false,
    });

    if (uploadError) throw uploadError;

    const {
      data: { publicUrl },
    } = supabase.storage.from('avatars').getPublicUrl(fileName);

    return publicUrl;
  } catch (err) {
    console.error('Photo upload error:', err);
    toast.error('Error subiendo la foto');
    return null;
  }
}

interface Props {
  mode: 'create' | 'edit';
}

async function validateAndCompressImage(file: File): Promise<File> {
  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const MAX_SIZE = 2 * 1024 * 1024;
  const MAX_DIMENSION = 2048;
  const TARGET_DIMENSION = 1024;
  const COMPRESSION_QUALITY = 0.8;

  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Tipo de archivo no permitido. Solo JPG, PNG o WebP.');
  }
  if (file.size > 2 * 1024 * 1024) {
    throw new Error('El archivo supera el límite de 2MB.');
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      if (img.width > 2048 || img.height > 2048) {
        reject(new Error('La imagen supera el máximo de 2048x2048px.'));
        return;
      }

      const ratio = Math.min(1024 / img.width, 1024 / img.height, 1);
      const newWidth = Math.round(img.width * ratio);
      const newHeight = Math.round(img.height * ratio);

      const canvas = document.createElement('canvas');
      canvas.width = newWidth;
      canvas.height = newHeight;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, newWidth, newHeight);

      canvas.toBlob(
        (blob) => {
          if (blob) {
            const compressedFile = new File([blob!], 'avatar.webp', {
              type: 'image/webp',
              lastModified: Date.now(),
            });
            resolve(compressedFile);
          } else {
            reject(new Error('Error al comprimir la imagen.'));
          }
        },
        'image/webp',
        0.8
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No se pudo leer la imagen. Archivo inválido o corrupto.'));
    };

    img.src = objectUrl;
  });
}

interface Props {
  mode: 'create' | 'edit';
}

export default function PersonFormPage({ mode }: Props) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { createPerson, updatePerson, fetchPeople, people } = usePeopleStore();
  const { groups, fetchGroups } = useGroupsStore();
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<PersonForm>({
    resolver: zodResolver(personSchema),
    defaultValues: {
      relationship_type: 'friend',
      birth_year: null,
      group_ids: [],
    },
  });

  useEffect(() => {
    fetchGroups();
    if (mode === 'edit') fetchPeople();
  }, [mode, fetchGroups, fetchPeople]);

  const editingPerson = mode === 'edit' && id ? people.find((p) => p.id === id) : undefined;

  useEffect(() => {
    if (!editingPerson) return;
    reset({
      name: editingPerson.name,
      birth_day: editingPerson.birth_day,
      birth_month: editingPerson.birth_month,
      birth_year: editingPerson.birth_year,
      relationship_type: editingPerson.relationship_type,
      whatsapp: editingPerson.whatsapp,
      instagram: editingPerson.instagram,
      notes: editingPerson.notes,
      group_ids: editingPerson.groups?.map((g) => g.id) || [],
    });
    if (editingPerson.photo_url) setPhotoPreview(editingPerson.photo_url);
  }, [editingPerson, reset]);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const compressedFile = await validateAndCompressImage(file);
      setPhotoFile(compressedFile);
      setPhotoPreview(URL.createObjectURL(compressedFile));
      setValue('photo', compressedFile);
      toast.success('Imagen optimizada y lista para subir');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error procesando la imagen');
    }
  };

  const removePhoto = () => {
    setPhotoPreview(null);
    setPhotoFile(null);
    setValue('photo', null);
  };

  const onSubmit = async (data: PersonForm) => {
    setUploading(true);
    try {
      let photoUrl: string | null = null;

      if (data.photo) {
        photoUrl = await uploadPhoto(data.photo);
        if (!photoUrl) {
          setUploading(false);
          return;
        }
      } else if (mode === 'edit' && photoPreview && !photoFile) {
        const { people } = usePeopleStore.getState();
        const person = people.find((p) => p.id === id);
        photoUrl = person?.photo_url || null;
      }

      const personData = {
        name: data.name,
        birth_day: data.birth_day,
        birth_month: data.birth_month,
        birth_year: data.birth_year ?? null,
        relationship_type: data.relationship_type,
        whatsapp: data.whatsapp ?? null,
        instagram: data.instagram ?? null,
        notes: data.notes ?? null,
        photo_url: photoUrl,
        group_ids: data.group_ids ?? [],
      };

      if (mode === 'create') {
        await createPerson(personData);
      } else if (id) {
        await updatePerson(id, personData);
      }
      navigate('/people');
    } catch (err) {
      // Error handled in store
    } finally {
      setUploading(false);
    }
  };

  if (mode === 'edit' && !id) return null;

  return (
    <div className="shell max-w-2xl mx-auto pb-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-6"
      >
        <h1 className="text-2xl font-bold text-[var(--color-ink)]">
          {mode === 'create' ? 'Nueva persona' : 'Editar persona'}
        </h1>
        <p className="text-[var(--color-muted)] mt-1">
          {mode === 'create'
            ? 'Agregá un cumpleaños para no olvidarlo'
            : 'Actualizá la información'}
        </p>
      </motion.div>

      <motion.form
        onSubmit={handleSubmit(onSubmit)}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="glass-card p-6 space-y-6"
      >
        {/* Photo */}
        <div>
          <label className="label-micro">Foto</label>
          <div className="flex items-center gap-4">
            <div className="relative w-24 h-24 rounded-full bg-[var(--color-nav-fill)] overflow-hidden flex items-center justify-center">
              {photoPreview ? (
                <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <span className="text-4xl">🎂</span>
              )}
              <label className="absolute bottom-0 right-0 bg-[var(--color-primary)] text-white p-2 rounded-full hover:bg-[var(--color-primary-dark)] cursor-pointer transition-colors">
                <Camera className="h-4 w-4" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="sr-only"
                />
              </label>
              {photoPreview && (
                <button
                  type="button"
                  onClick={removePhoto}
                  className="absolute top-0 right-0 bg-red-500 text-white p-1 rounded-full hover:bg-red-600 transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
            <div className="text-sm text-[var(--color-muted)]">
              <p>JPG, PNG hasta 2MB</p>
              <p>Se recorta automáticamente a cuadrado</p>
            </div>
          </div>
        </div>

        {/* Name */}
        <div>
          <label htmlFor="name" className="label-micro">Nombre *</label>
          <input
            {...register('name')}
            id="name"
            type="text"
            disabled={uploading}
            className="w-full px-4 py-2.5 border border-[var(--color-glass-border)]
                       rounded-[var(--radius-field)] bg-[var(--color-nav-fill)]
                       text-[var(--color-ink)] placeholder-[var(--color-muted)]
                       focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none
                       transition-shadow duration-150 disabled:opacity-50"
            placeholder="Ej: Juan"
          />
          {errors.name && <p className="mt-1 text-sm text-red-500">{errors.name.message}</p>}
        </div>

        {/* Birthday */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="birth_day" className="label-micro">Día *</label>
            <select
              {...register('birth_day', { valueAsNumber: true })}
              id="birth_day"
              className="w-full px-4 py-2.5 border border-[var(--color-glass-border)]
                         rounded-[var(--radius-field)] bg-[var(--color-nav-fill)]
                         text-[var(--color-ink)] focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none"
            >
              <option value="">Día</option>
              {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            {errors.birth_day && <p className="mt-1 text-sm text-red-500">{errors.birth_day.message}</p>}
          </div>
          <div>
            <label htmlFor="birth_month" className="label-micro">Mes *</label>
            <select
              {...register('birth_month', { valueAsNumber: true })}
              id="birth_month"
              className="w-full px-4 py-2.5 border border-[var(--color-glass-border)]
                         rounded-[var(--radius-field)] bg-[var(--color-nav-fill)]
                         text-[var(--color-ink)] focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none"
            >
              <option value="">Mes</option>
              {MONTHS.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
            {errors.birth_month && <p className="mt-1 text-sm text-red-500">{errors.birth_month.message}</p>}
          </div>
          <div>
            <label htmlFor="birth_year" className="label-micro">Año (opcional)</label>
            <select
              {...register('birth_year', { valueAsNumber: true })}
              id="birth_year"
              className="w-full px-4 py-2.5 border border-[var(--color-glass-border)]
                         rounded-[var(--radius-field)] bg-[var(--color-nav-fill)]
                         text-[var(--color-ink)] focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none"
            >
              <option value="">Año</option>
              {Array.from(
                { length: new Date().getFullYear() - 1900 + 1 },
                (_, i) => new Date().getFullYear() - i
              ).map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Relationship */}
        <div>
          <label htmlFor="relationship_type" className="label-micro">Relación</label>
          <select
            {...register('relationship_type')}
            id="relationship_type"
            className="w-full px-4 py-2.5 border border-[var(--color-glass-border)]
                       rounded-[var(--radius-field)] bg-[var(--color-nav-fill)]
                       text-[var(--color-ink)] focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none"
          >
            {RELATIONSHIPS.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
        </div>

        {/* Groups */}
        <div>
          <label className="label-micro">Grupos</label>
          <div className="flex flex-wrap gap-2">
            {groups.map((g) => (
              <label
                key={g.id}
                className="inline-flex items-center gap-2 px-3 py-1.5 border border-[var(--color-glass-border)]
                           rounded-[var(--radius-field)] cursor-pointer hover:bg-[var(--color-glass-hover)]
                           transition-colors bg-[var(--color-nav-fill)]"
              >
                <input
                  type="checkbox"
                  {...register('group_ids')}
                  value={g.id}
                  className="w-4 h-4 text-[var(--color-primary)] border-[var(--color-glass-border)]
                             rounded focus:ring-[var(--color-primary)]"
                />
                <span className="text-sm">{g.emoji || '📁'} {g.name}</span>
              </label>
            ))}
          </div>
        </div>

        {/* WhatsApp & Instagram */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="whatsapp" className="label-micro">WhatsApp</label>
            <input
              {...register('whatsapp')}
              id="whatsapp"
              type="tel"
              className="w-full px-4 py-2.5 border border-[var(--color-glass-border)]
                         rounded-[var(--radius-field)] bg-[var(--color-nav-fill)]
                         text-[var(--color-ink)] placeholder-[var(--color-muted)]
                         focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none"
              placeholder="5491112345678"
            />
          </div>
          <div>
            <label htmlFor="instagram" className="label-micro">Instagram</label>
            <input
              {...register('instagram')}
              id="instagram"
              type="text"
              className="w-full px-4 py-2.5 border border-[var(--color-glass-border)]
                         rounded-[var(--radius-field)] bg-[var(--color-nav-fill)]
                         text-[var(--color-ink)] placeholder-[var(--color-muted)]
                         focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none"
              placeholder="@usuario"
            />
          </div>
        </div>

        {/* Notes */}
        <div>
          <label htmlFor="notes" className="label-micro">Notas</label>
          <textarea
            {...register('notes')}
            id="notes"
            rows={3}
            className="w-full px-4 py-2.5 border border-[var(--color-glass-border)]
                       rounded-[var(--radius-field)] bg-[var(--color-nav-fill)]
                       text-[var(--color-ink)] placeholder-[var(--color-muted)]
                       focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none
                       resize-none"
            placeholder="Le gustan las plantas, mencionó que quiere una cafetera..."
          />
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-4 border-t border-[var(--color-glass-border)]">
          <button
            type="button"
            onClick={() => navigate('/people')}
            className="flex-1 py-2.5 px-4 border border-[var(--color-glass-border)]
                       rounded-[var(--radius-field)] font-medium text-[var(--color-ink)]
                       hover:bg-[var(--color-glass-hover)] transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={uploading}
            className="flex-1 py-2.5 px-4 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)]
                       text-white font-medium rounded-[var(--radius-field)] transition-colors
                       disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === 'create' ? 'Crear persona' : 'Guardar cambios'}
          </button>
        </div>
      </motion.form>
    </div>
  );
}