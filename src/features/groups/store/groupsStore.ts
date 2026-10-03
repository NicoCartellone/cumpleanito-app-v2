import { create } from 'zustand';
import { supabase } from '@/shared/lib/supabase';
import type { Group, Database } from '@/integrations/supabase/types';
import { toast } from '@/shared/components/ui/Toast';

type GroupRow = Database['public']['Tables']['groups']['Row'];

type GroupCreateData = Omit<GroupRow, 'id' | 'created_at' | 'updated_at' | 'user_id'> & {
  emoji?: string | null;
};
type GroupUpdateData = Partial<Omit<GroupRow, 'id' | 'created_at' | 'updated_at' | 'user_id'>> & {
  emoji?: string | null;
};

interface GroupsState {
  groups: Group[];
  loading: boolean;
  fetchGroups: () => Promise<void>;
  createGroup: (data: GroupCreateData) => Promise<Group | null>;
  updateGroup: (id: string, data: GroupUpdateData) => Promise<void>;
  deleteGroup: (id: string) => Promise<void>;
}

export const useGroupsStore = create<GroupsState>((set, get) => ({
  groups: [],
  loading: false,

  fetchGroups: async () => {
    set({ loading: true });
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('groups')
        .select('*')
        .eq('user_id', user.id)
        .order('name');

      if (error) throw error;
      set({ groups: data || [] });
    } catch (err) {
      console.error('Fetch groups error:', err);
      toast.error('Error cargando grupos');
    } finally {
      set({ loading: false });
    }
  },

  createGroup: async (data) => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const { data: group, error } = await supabase
      .from('groups')
      .insert({ ...data, user_id: user.id })
      .select()
      .single();

    if (error) {
      toast.error('Error creando grupo');
      throw error;
    }

    set((state) => ({ groups: [...state.groups, group] }));
    toast.success('Grupo creado');
    return group;
  },

  updateGroup: async (id, data) => {
    const { error } = await supabase.from('groups').update(data).eq('id', id);

    if (error) {
      toast.error('Error actualizando grupo');
      throw error;
    }

    set((state) => ({
      groups: state.groups.map((g) => (g.id === id ? { ...g, ...data } : g)),
    }));
    toast.success('Grupo actualizado');
  },

  deleteGroup: async (id) => {
    const { error } = await supabase.from('groups').delete().eq('id', id);

    if (error) {
      toast.error('Error eliminando grupo');
      throw error;
    }

    set((state) => ({ groups: state.groups.filter((g) => g.id !== id) }));
    toast.success('Grupo eliminado');
  },
}));
