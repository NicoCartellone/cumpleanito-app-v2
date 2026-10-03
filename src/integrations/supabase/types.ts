// Tipos que coinciden con nuestro esquema real de base de datos

export type Json = Record<string, unknown>;

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          avatar_url: string | null;
          birth_date: string | null;
          timezone: string;
          onboarding_completed: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          avatar_url?: string | null;
          birth_date?: string | null;
          timezone?: string;
          onboarding_completed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string | null;
          avatar_url?: string | null;
          birth_date?: string | null;
          timezone?: string;
          onboarding_completed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      people: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          birth_day: number;
          birth_month: number;
          birth_year: number | null;
          photo_url: string | null;
          relationship_type:
            'family' | 'friend' | 'work' | 'acquaintance' | 'partner' | 'other' | null;
          whatsapp: string | null;
          instagram: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          birth_day: number;
          birth_month: number;
          birth_year?: number | null;
          photo_url?: string | null;
          relationship_type?:
            'family' | 'friend' | 'work' | 'acquaintance' | 'partner' | 'other' | null;
          whatsapp?: string | null;
          instagram?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          birth_day?: number;
          birth_month?: number;
          birth_year?: number | null;
          photo_url?: string | null;
          relationship_type?:
            'family' | 'friend' | 'work' | 'acquaintance' | 'partner' | 'other' | null;
          whatsapp?: string | null;
          instagram?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'people_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      groups: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          emoji: string | null;
          color: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          emoji?: string | null;
          color?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          emoji?: string | null;
          color?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'groups_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      people_groups: {
        Row: { person_id: string; group_id: string };
        Insert: { person_id: string; group_id: string };
        Update: { person_id?: string; group_id?: string };
        Relationships: [];
      };
      push_subscriptions: {
        Row: {
          id: string;
          user_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          user_agent: string | null;
          active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          user_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          user_agent?: string | null;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          endpoint?: string;
          p256dh?: string;
          auth?: string;
          user_agent?: string | null;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'push_subscriptions_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      notification_preferences: {
        Row: {
          user_id: string;
          enabled: boolean;
          days_before: number[];
          updated_at: string;
        };
        Insert: {
          user_id: string;
          enabled?: boolean;
          days_before?: number[];
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          enabled?: boolean;
          days_before?: number[];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'notification_preferences_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      meta: {
        Row: { key: string; value: Json; updated_at: string };
        Insert: { key: string; value: Json; updated_at?: string };
        Update: { key?: string; value?: Json; updated_at?: string };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      send_daily_birthday_notifications: { Args: Record<string, never>; Returns: undefined };
      handle_new_user: { Args: Record<string, never>; Returns: unknown };
      handle_new_user_notification_prefs: { Args: Record<string, never>; Returns: unknown };
      moddatetime: { Args: Record<string, never>; Returns: unknown };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

// Tipos extendidos para incluir relaciones joined
export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Person = Database['public']['Tables']['people']['Row'] & {
  groups?: Group[];
  emoji?: string | null;
};
export type Group = Database['public']['Tables']['groups']['Row'] & {
  members?: Person[];
};
export type PeopleGroup = Database['public']['Tables']['people_groups']['Row'];
export type PushSubscription = Database['public']['Tables']['push_subscriptions']['Row'];
export type NotificationPreference =
  Database['public']['Tables']['notification_preferences']['Row'];
export type Meta = Database['public']['Tables']['meta']['Row'];
