export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      card_calendars: {
        Row: {
          card_id: string;
          closing_lead_days: number;
          due_day: number;
          effective_from: string;
          id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          card_id: string;
          closing_lead_days: number;
          due_day: number;
          effective_from: string;
          id?: string;
          user_id: string;
        };
        Update: {
          card_id?: string;
          closing_lead_days?: number;
          due_day?: number;
          effective_from?: string;
          id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'card_calendars_user_id_card_id_fkey';
            columns: ['user_id', 'card_id'];
            isOneToOne: false;
            referencedRelation: 'cards';
            referencedColumns: ['user_id', 'id'];
          },
        ];
      };
      cards: {
        Row: {
          active: boolean;
          color: string;
          id: string;
          institution: string;
          name: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          color: string;
          id?: string;
          institution: string;
          name: string;
          user_id?: string;
        };
        Update: {
          active?: boolean;
          color?: string;
          id?: string;
          institution?: string;
          name?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          active: boolean;
          id: string;
          name: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          id?: string;
          name: string;
          user_id?: string;
        };
        Update: {
          active?: boolean;
          id?: string;
          name?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      purchases: {
        Row: {
          card_id: string;
          category_id: string;
          description: string;
          first_invoice_month: string;
          id: string;
          installment_count: number;
          notes: string | null;
          purchase_date: string | null;
          total_amount_cents: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          card_id: string;
          category_id: string;
          description: string;
          first_invoice_month: string;
          id?: string;
          installment_count: number;
          notes?: string | null;
          purchase_date?: string | null;
          total_amount_cents: number;
          user_id?: string;
        };
        Update: {
          card_id?: string;
          category_id?: string;
          description?: string;
          first_invoice_month?: string;
          id?: string;
          installment_count?: number;
          notes?: string | null;
          purchase_date?: string | null;
          total_amount_cents?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'purchases_user_id_card_id_fkey';
            columns: ['user_id', 'card_id'];
            isOneToOne: false;
            referencedRelation: 'cards';
            referencedColumns: ['user_id', 'id'];
          },
          {
            foreignKeyName: 'purchases_user_id_category_id_fkey';
            columns: ['user_id', 'category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['user_id', 'id'];
          },
        ];
      };
      subscription_versions: {
        Row: {
          amount_cents: number;
          card_id: string;
          effective_from: string;
          id: string;
          subscription_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount_cents: number;
          card_id: string;
          effective_from: string;
          id?: string;
          subscription_id: string;
          user_id: string;
        };
        Update: {
          amount_cents?: number;
          card_id?: string;
          effective_from?: string;
          id?: string;
          subscription_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'subscription_versions_user_id_card_id_fkey';
            columns: ['user_id', 'card_id'];
            isOneToOne: false;
            referencedRelation: 'cards';
            referencedColumns: ['user_id', 'id'];
          },
          {
            foreignKeyName: 'subscription_versions_user_id_subscription_id_fkey';
            columns: ['user_id', 'subscription_id'];
            isOneToOne: false;
            referencedRelation: 'subscriptions';
            referencedColumns: ['user_id', 'id'];
          },
        ];
      };
      subscriptions: {
        Row: {
          category_id: string;
          end_date: string | null;
          id: string;
          name: string;
          notes: string | null;
          start_date: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          category_id: string;
          end_date?: string | null;
          id?: string;
          name: string;
          notes?: string | null;
          start_date: string;
          user_id: string;
        };
        Update: {
          category_id?: string;
          end_date?: string | null;
          id?: string;
          name?: string;
          notes?: string | null;
          start_date?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'subscriptions_user_id_category_id_fkey';
            columns: ['user_id', 'category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['user_id', 'id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      cancel_subscription: {
        Args: { ends_on: string; target_subscription: string };
        Returns: undefined;
      };
      create_card: {
        Args: {
          card_color: string;
          card_name: string;
          day_of_month: number;
          institution_name: string;
          known_since: string;
          lead_days: number;
        };
        Returns: string;
      };
      create_subscription: {
        Args: {
          charge_cents: number;
          first_charge: string;
          subscription_name: string;
          subscription_notes: string;
          target_card: string;
          target_category: string;
        };
        Returns: string;
      };
      schedule_card_calendar: {
        Args: {
          day_of_month: number;
          lead_days: number;
          starts_on: string;
          target_card: string;
        };
        Returns: string;
      };
      schedule_subscription_version: {
        Args: {
          charge_cents: number;
          starts_on: string;
          target_card: string;
          target_subscription: string;
        };
        Returns: string;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  'public'
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] &
        DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] &
        DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;
