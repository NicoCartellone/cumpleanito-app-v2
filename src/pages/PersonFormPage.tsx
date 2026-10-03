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

interface Props {
  mode: 'create' | 'edit';
}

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

  // Fetch on mount. The edit form is populated by the effect below once the
  // person actually arrives in the store. Reading usePeopleStore.getState()
  // here raced the fetch and left the form empty on direct navigation to
  // /people/:id/edit, because it never re-ran after the data landed.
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

  // Constantes de validación
  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const MAX_SIZE = 2 * 1024 * 1024; // 2MB
  const MAX_DIMENSION = 2048; // px
  const TARGET_DIMENSION = 1024; // px lado largo
  const COMPRESSION_QUALITY = 0.8;

  // Validar y comprimir imagen
  async function validateAndCompressImage(file: File): Promise<File> {
    // 1. Validar tipo MIME
    if (!ALLOWED_TYPES.includes(file.type)) {
      throw new Error('Tipo de archivo no permitido. Solo JPG, PNG o WebP.');
    }

    // 2. Validar tamaño
    if (file.size > MAX_SIZE) {
      throw new Error('El archivo supera el límite de 2MB.');
    }

    // 3. Validar dimensiones y comprimir
    return new Promise((resolve, reject) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);

      img.onload = () => {
        URL.revokeObjectURL(objectUrl);

        // Validar dimensiones
        if (img.width > MAX_DIMENSION || img.height > MAX_DIMENSION) {
          reject(new Error(`La imagen supera el máximo de ${MAX_DIMENSION}x${MAX_DIMENSION}px.`));
          return;
        }

        // Calcular nuevas dimensiones manteniendo aspect ratio
        const ratio = Math.min(TARGET_DIMENSION / img.width, TARGET_DIMENSION / img.height, 1);
        const newWidth = Math.round(img.width * ratio);
        const newHeight = Math.round(img.height * ratio);

        // Comprimir con canvas
        const canvas = document.createElement('canvas');
        canvas.width = newWidth;
        canvas.height = newHeight;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0, newWidth, newHeight);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              // Convertir a WebP siempre para consistencia y menor tamaño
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
          COMPRESSION_QUALITY
        );
      };

      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('No se pudo leer la imagen. Archivo inválido o corrupto.'));
      };

      img.src = objectUrl;
    });
  }

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      // Validar y comprimir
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

      // Upload photo if present
      if (data.photo) {
        photoUrl = await uploadPhoto(data.photo);
        if (!photoUrl) {
          setUploading(false);
          return;
        }
      } else if (mode === 'edit' && photoPreview && !photoFile) {
        // Keep existing photo URL when editing and no new photo selected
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
    <div className="p-4 sm:p-6 max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          {mode === 'create' ? 'Nueva persona' : 'Editar persona'}
        </h1>
        <p className="text-gray-500 dark:text-gray-400">
          {mode === 'create'
            ? 'Agregá un cumpleaños para no olvidarlo'
            : 'Actualizá la información'}
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 space-y-6"
      >
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Foto
          </label>
          <div className="flex items-center gap-4">
            <div className="relative w-24 h-24 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden flex items-center justify-center">
              {photoPreview ? (
                <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <span className="text-4xl">🎂</span>
              )}
              <label className="absolute bottom-0 right-0 bg-purple-600 text-white p-2 rounded-full hover:bg-purple-700 cursor-pointer transition-colors">
                <Camera className="w-4 h-4" />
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
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <div className="text-sm text-gray-500 dark:text-gray-400">
              <p>JPG, PNG hasta 2MB</p>
              <p>Se recorta automáticamente a cuadrado</p>
            </div>
          </div>
        </div>

        <div>
          <label
            htmlFor="name"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
          >
            Nombre *
          </label>
          <input
            {...register('name')}
            id="name"
            type="text"
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
            placeholder="Ej: Juan"
            disabled={uploading}
          />
          {errors.name && <p className="mt-1 text-sm text-red-500">{errors.name.message}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="birth_day"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Día *
            </label>
            <select
              {...register('birth_day', { valueAsNumber: true })}
              id="birth_day"
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
            >
              <option value="">Día</option>
              {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            {errors.birth_day && (
              <p className="mt-1 text-sm text-red-500">{errors.birth_day.message}</p>
            )}
          </div>
          <div>
            <label
              htmlFor="birth_month"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Mes *
            </label>
            <select
              {...register('birth_month', { valueAsNumber: true })}
              id="birth_month"
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
            >
              <option value="">Mes</option>
              {MONTHS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
            {errors.birth_month && (
              <p className="mt-1 text-sm text-red-500">{errors.birth_month.message}</p>
            )}
          </div>
          <div>
            <label
              htmlFor="birth_year"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Año (opcional)
            </label>
            <select
              {...register('birth_year', { valueAsNumber: true })}
              id="birth_year"
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
            >
              <option value="">Año</option>
              {Array.from(
                { length: new Date().getFullYear() - 1900 + 1 },
                (_, i) => new Date().getFullYear() - i
              ).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="relationship_type"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
          >
            Relación
          </label>
          <select
            {...register('relationship_type')}
            id="relationship_type"
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
          >
            {RELATIONSHIPS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Grupos
          </label>
          <div className="flex flex-wrap gap-2">
            {groups.map((g) => (
              <label
                key={g.id}
                className="inline-flex items-center gap-2 px-3 py-1 border rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <input
                  type="checkbox"
                  {...register('group_ids')}
                  value={g.id}
                  className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                />
                <span className="text-sm">
                  {g.emoji || '📁'} {g.name}
                </span>
              </label>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="whatsapp"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              WhatsApp
            </label>
            <input
              {...register('whatsapp')}
              id="whatsapp"
              type="tel"
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
              placeholder="5491112345678"
            />
          </div>
          <div>
            <label
              htmlFor="instagram"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Instagram
            </label>
            <input
              {...register('instagram')}
              id="instagram"
              type="text"
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
              placeholder="@usuario"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="notes"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
          >
            Notas
          </label>
          <textarea
            {...register('notes')}
            id="notes"
            rows={3}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none resize-none"
            placeholder="Le gustan las plantas, mencionó que quiere una cafetera..."
          />
        </div>

        <div className="flex gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
          <button
            type="button"
            onClick={() => navigate('/people')}
            className="flex-1 py-2 px-4 border border-gray-300 dark:border-gray-600 rounded-lg font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={uploading}
            className="flex-1 py-2 px-4 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {uploading && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === 'create' ? 'Crear persona' : 'Guardar cambios'}
          </button>
        </div>
      </form>
    </div>
  );
}
