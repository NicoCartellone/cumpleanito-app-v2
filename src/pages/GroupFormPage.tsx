import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Palette } from 'lucide-react';
import { useGroupsStore } from '@/features/groups/store/groupsStore';
import { toast } from '@/shared/components/ui/Toast';

const groupSchema = z.object({
  name: z.string().min(1, 'Nombre requerido'),
  emoji: z.string().max(2).optional(),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .optional(),
});

type GroupForm = z.infer<typeof groupSchema>;

const DEFAULT_COLORS = [
  '#6366f1',
  '#ec4899',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#06b6d4',
  '#84cc16',
  '#f97316',
  '#64748b',
];

interface Props {
  mode: 'create' | 'edit';
}

export default function GroupFormPage({ mode }: Props) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { groups, createGroup, updateGroup, fetchGroups } = useGroupsStore();
  const [selectedColor, setSelectedColor] = useState<string>('#6366f1');

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<GroupForm>({
    resolver: zodResolver(groupSchema),
    defaultValues: {
      emoji: '📁',
      color: '#6366f1',
    },
  });

  // Fetch the list on mount. The form itself is populated by the effect below,
  // which re-runs once the group actually lands in the store. Reading the store
  // inside this effect would race the async fetch and leave the form empty on
  // direct navigation to /groups/:id/edit.
  useEffect(() => {
    fetchGroups();
  }, [fetchGroups]);

  const editingGroup = mode === 'edit' && id ? groups.find((g) => g.id === id) : undefined;

  useEffect(() => {
    if (!editingGroup) return;
    reset({
      name: editingGroup.name,
      emoji: editingGroup.emoji ?? undefined,
      color: editingGroup.color ?? undefined,
    });
    setSelectedColor(editingGroup.color || '#6366f1');
  }, [editingGroup, reset]);

  const onSubmit = async (data: GroupForm) => {
    const payload = {
      ...data,
      color: selectedColor,
      emoji: data.emoji ?? '📁',
    };
    try {
      if (mode === 'create') {
        await createGroup(payload);
      } else if (id) {
        await updateGroup(id, payload);
      }
      navigate('/groups');
    } catch (err) {
      // Error handled in store
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-md mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          {mode === 'create' ? 'Nuevo grupo' : 'Editar grupo'}
        </h1>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 space-y-6"
      >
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
            placeholder="Ej: Familia, Amigos, Trabajo"
          />
          {errors.name && <p className="mt-1 text-sm text-red-500">{errors.name.message}</p>}
        </div>

        <div>
          <label
            htmlFor="emoji"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
          >
            Emoji
          </label>
          <input
            {...register('emoji')}
            id="emoji"
            type="text"
            maxLength={2}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none text-2xl text-center"
            placeholder="📁"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Color
          </label>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={selectedColor}
              onChange={(e) => setSelectedColor(e.target.value)}
              className="w-12 h-12 rounded-lg border-2 border-transparent hover:border-gray-400 cursor-pointer"
            />
            <div className="flex flex-wrap gap-2">
              {DEFAULT_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setSelectedColor(color)}
                  className={`w-8 h-8 rounded-lg border-2 transition-all ${selectedColor === color ? 'border-gray-900 dark:border-white scale-110' : 'border-transparent hover:border-gray-400'}`}
                  style={{ backgroundColor: color }}
                  aria-label={color}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
          <button
            type="button"
            onClick={() => navigate('/groups')}
            className="flex-1 py-2 px-4 border border-gray-300 dark:border-gray-600 rounded-lg font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="flex-1 py-2 px-4 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            <Loader2 className="w-4 h-4 animate-spin" style={{ display: 'none' }} />
            {mode === 'create' ? 'Crear grupo' : 'Guardar cambios'}
          </button>
        </div>
      </form>
    </div>
  );
}
