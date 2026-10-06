import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, Session, AuthError } from '@supabase/supabase-js';
import { supabase } from '@/shared/lib/supabase';
import type { Profile, NotificationPreference } from '@/integrations/supabase/types';

interface AuthState {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  notificationPrefs: NotificationPreference | null;
  loading: boolean;
  initialized: boolean;
  error: string | null;
}

interface AuthActions {
  initializeAuth: () => Promise<void>;
  signInWithPassword: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signUpWithPassword: (
    email: string,
    password: string,
    data: { full_name: string; birth_date: string }
  ) => Promise<{ error: AuthError | null }>;
  signInWithOAuth: (provider: 'google') => Promise<{ error: AuthError | null }>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<void>;
  updateNotificationPrefs: (updates: Partial<NotificationPreference>) => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState & AuthActions>()(
  persist(
    (set, get) => ({
      user: null,
      session: null,
      profile: null,
      notificationPrefs: null,
      loading: false,
      initialized: false,
      error: null,

      initializeAuth: async () => {
        set({ initialized: true, loading: true });
        try {
          const {
            data: { session },
          } = await supabase.auth.getSession();
          if (session) {
            set({ session, user: session.user });
            const { data: profile } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', session.user.id)
              .single();
            set({ profile });
            
            // Fetch notification preferences
            const { data: prefs } = await supabase
              .from('notification_preferences')
              .select('*')
              .eq('user_id', session.user.id)
              .single();
            set({ notificationPrefs: prefs });
          }
        } catch (err) {
          console.error('Auth initialization error:', err);
        } finally {
          set({ loading: false });
        }

        supabase.auth.onAuthStateChange(async (event, session) => {
          if (event === 'SIGNED_IN' && session) {
            set({ session, user: session.user });
            const { data: profile } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', session.user.id)
              .single();
            set({ profile });
            
            // Fetch notification preferences
            const { data: prefs } = await supabase
              .from('notification_preferences')
              .select('*')
              .eq('user_id', session.user.id)
              .single();
            set({ notificationPrefs: prefs });
          } else if (event === 'SIGNED_OUT') {
            set({ user: null, session: null, profile: null, notificationPrefs: null });
          } else if (event === 'TOKEN_REFRESHED' && session) {
            set({ session, user: session.user });
          }
        });
      },

      signInWithPassword: async (email: string, password: string) => {
        set({ loading: true, error: null });
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        set({ loading: false });
        if (error) set({ error: error.message });
        return { error };
      },

      signUpWithPassword: async (email: string, password: string, data) => {
        set({ loading: true, error: null });
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            // Without this, confirmation links fall back to the Supabase Site
            // URL instead of the current origin, which sends the user to
            // localhost in production.
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: {
              full_name: data.full_name,
              birth_date: data.birth_date,
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            },
          },
        });
        set({ loading: false });
        if (error) set({ error: error.message });
        return { error };
      },

      signInWithOAuth: async (provider: 'google') => {
        set({ loading: true, error: null });
        const { error } = await supabase.auth.signInWithOAuth({
          provider,
          options: {
            redirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        set({ loading: false });
        if (error) set({ error: error.message });
        return { error };
      },

      signOut: async () => {
        set({ loading: true });
        await supabase.auth.signOut();
        set({ user: null, session: null, profile: null, loading: false });
      },

      updateProfile: async (updates: Partial<Profile>) => {
        const { user } = get();
        if (!user) return;
        const { error } = await supabase.from('profiles').update(updates).eq('id', user.id);
        if (error) throw error;
        set((state) => ({
          profile: state.profile ? { ...state.profile, ...updates } : null,
        }));
      },

      updateNotificationPrefs: async (updates: Partial<NotificationPreference>) => {
        const { user } = get();
        if (!user) return;
        const { error } = await supabase
          .from('notification_preferences')
          .upsert({ user_id: user.id, ...updates }, { onConflict: 'user_id' });
        if (error) throw error;
        set((state) => ({
          notificationPrefs: state.notificationPrefs
            ? { ...state.notificationPrefs, ...updates }
            : { user_id: user.id, enabled: true, days_before: [7, 1, 0], ...updates } as NotificationPreference,
        }));
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: 'auth-storage',
      partialize: () => ({}),
    }
  )
);
