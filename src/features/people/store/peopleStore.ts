import { create } from 'zustand';
import { supabase } from '@/shared/lib/supabase';
import type { Person } from '@/integrations/supabase/types';
import { toast } from '@/shared/components/ui/Toast';

interface PersonCreateData extends Omit<Person, 'id' | 'created_at' | 'updated_at' | 'user_id'> {
  group_ids?: string[];
}

interface PersonUpdateData extends Partial<
  Omit<Person, 'id' | 'created_at' | 'updated_at' | 'user_id'>
> {
  group_ids?: string[];
}

interface PeopleState {
  people: Person[];
  search: string;
  filterGroup: string;
  loading: boolean;
  setSearch: (search: string) => void;
  setFilterGroup: (filterGroup: string) => void;
  fetchPeople: () => Promise<void>;
  createPerson: (data: PersonCreateData) => Promise<Person | null>;
  updatePerson: (id: string, data: PersonUpdateData) => Promise<void>;
  deletePerson: (id: string) => Promise<void>;
}

export const usePeopleStore = create<PeopleState>((set, get) => ({
  people: [],
  search: '',
  filterGroup: '',
  loading: false,

  setSearch: (search) => set({ search }),
  setFilterGroup: (filterGroup) => set({ filterGroup }),

  fetchPeople: async () => {
    set({ loading: true });
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('people')
        .select(
          `
          *,
          groups:people_groups(group:groups(*))
        `
        )
        .eq('user_id', user.id)
        .order('birth_month', { ascending: true })
        .order('birth_day', { ascending: true });

      if (error) throw error;

      // Transform the nested groups data
      const peopleWithGroups = (data || []).map((p: any) => ({
        ...p,
        groups: p.groups?.map((g: any) => g.group) || [],
      }));

      set({ people: peopleWithGroups });
    } catch (err) {
      console.error('Fetch people error:', err);
      toast.error('Error cargando personas');
    } finally {
      set({ loading: false });
    }
  },

  createPerson: async (data) => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const { group_ids, ...personData } = data;

    const { data: person, error } = await supabase
      .from('people')
      .insert({ ...personData, user_id: user.id })
      .select()
      .single();

    if (error) {
      toast.error('Error creando persona');
      throw error;
    }

    // Insert group relations
    if (group_ids?.length) {
      await supabase
        .from('people_groups')
        .insert(group_ids.map((group_id: string) => ({ person_id: person.id, group_id })));
    }

    const newPerson = { ...person, groups: [] };
    set((state) => ({ people: [...state.people, newPerson] }));
    toast.success('Persona agregada');
    return newPerson;
  },

  updatePerson: async (id, data) => {
    const { group_ids, ...personData } = data;

    const { error } = await supabase.from('people').update(personData).eq('id', id);

    if (error) {
      toast.error('Error actualizando persona');
      throw error;
    }

    // Update group relations
    if (group_ids !== undefined) {
      await supabase.from('people_groups').delete().eq('person_id', id);
      if (group_ids.length) {
        await supabase
          .from('people_groups')
          .insert(group_ids.map((group_id: string) => ({ person_id: id, group_id })));
      }
    }

    set((state) => ({
      people: state.people.map((p) => (p.id === id ? { ...p, ...personData } : p)),
    }));
    toast.success('Persona actualizada');
  },

  deletePerson: async (id) => {
    const { error } = await supabase.from('people').delete().eq('id', id);

    if (error) {
      toast.error('Error eliminando persona');
      throw error;
    }

    set((state) => ({ people: state.people.filter((p) => p.id !== id) }));
    toast.success('Persona eliminada');
  },
}));
