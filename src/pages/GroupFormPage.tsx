import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Palette } from 'lucide-react';
import { useGroupsStore } from '@/features/groups/store/groupsStore';
import { toast } from '@/shared/components/ui/Toast';
import { motion } from 'framer-motion';
import { fadeInUp, cardHover } from '@/shared/lib/animations';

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
    <div className="shell max-w-md mx-auto pb-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-6"
      >
        <h1 className="text-2xl font-bold text-[var(--color-ink)]">
          {mode === 'create' ? 'Nuevo grupo' : 'Editar grupo'}
        </h1>
      </motion.div>

      <motion.form
        onSubmit={handleSubmit(onSubmit)}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="glass-card p-6 space-y-6"
      >
        <div>
          <label
            htmlFor="name"
            className="label-micro"
          >
            Nombre *
          </label>
          <input
            {...register('name')}
            id="name"
            type="text"
            className="w-full px-4 py-2.5 border border-[var(--color-glass-border)]
                       rounded-[var(--radius-field)] bg-[var(--color-nav-fill)]
                       text-[var(--color-ink)] placeholder-[var(--color-muted)]
                       focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none
                       transition-shadow duration-150"
            placeholder="Ej: Familia, Amigos, Trabajo"
          />
          {errors.name && <p className="mt-1 text-sm text-red-500">{errors.name.message}</p>}
        </div>

        <div>
          <label
            htmlFor="emoji"
            className="label-micro"
          >
            Emoji
          </label>
          <input
            {...register('emoji')}
            id="emoji"
            type="text"
            maxLength={2}
            className="w-full px-4 py-2.5 border border-[var(--color-glass-border)]
                       rounded-[var(--radius-field)] bg-[var(--color-nav-fill)]
                       text-[var(--color-ink)] placeholder-[var(--color-muted)]
                       focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none
                       text-2xl text-center transition-shadow duration-150"
            placeholder="📁"
          />
        </div>

        <div>
          <label className="label-micro">
            Color
          </label>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={selectedColor}
              onChange={(e) => setSelectedColor(e.target.value)}
              className="w-12 h-12 rounded-[var(--radius-field)] border-2 border-[var(--color-glass-border)]
                         hover:border-[var(--color-primary)] cursor-pointer bg-[var(--color-nav-fill)]"
            />
            <div className="flex flex-wrap gap-2">
              {DEFAULT_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setSelectedColor(color)}
                  className={`w-8 h-8 rounded-[var(--radius-field)] border-2 transition-all ${
                    selectedColor === color
                      ? 'border-[var(--color-ink)] dark:border-white scale-110'
                      : 'border-transparent hover:border-[var(--color-glass-border)]'
                  }`}
                  style={{ backgroundColor: color }}
                  aria-label={color}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-3 pt-4 border-t border-[var(--color-glass-border)]">
          <button
            type="button"
            onClick={() => navigate('/groups')}
            className="flex-1 py-2.5 px-4 border border-[var(--color-glass-border)]
                       rounded-[var(--radius-field)] font-medium text-[var(--color-ink)]
                       hover:bg-[var(--color-glass-hover)] transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="flex-1 py-2.5 px-4 bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)]
                       text-white font-medium rounded-[var(--radius-field)] transition-colors
                       flex items-center justify-center gap-2"
          >
            {mode === 'create' ? 'Crear grupo' : 'Guardar cambios'}
          </button>
        </div>
      </motion.form>
    </div>
  );
}