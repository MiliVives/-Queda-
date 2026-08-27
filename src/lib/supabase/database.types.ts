// Tipos mínimos escritos a mano para las tablas que usa la app hasta ahora.
// Cuando el proyecto de Supabase esté creado, se pueden regenerar automáticamente con:
//   npx supabase gen types typescript --project-id <tu-project-id> > src/lib/supabase/database.types.ts

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          nombre: string;
          email: string;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["profiles"]["Row"]> & { id: string };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Row"]>;
        Relationships: [];
      };
      pantries: {
        Row: {
          id: string;
          nombre: string;
          owner_id: string;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["pantries"]["Row"]>;
        Update: Partial<Database["public"]["Tables"]["pantries"]["Row"]>;
        Relationships: [];
      };
      pantry_members: {
        Row: {
          pantry_id: string;
          user_id: string;
          rol: "dueño" | "colaborador";
          estado: "invitado" | "aceptado";
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["pantry_members"]["Row"]>;
        Update: Partial<Database["public"]["Tables"]["pantry_members"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "pantry_members_pantry_id_fkey";
            columns: ["pantry_id"];
            isOneToOne: false;
            referencedRelation: "pantries";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pantry_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      invitations: {
        Row: {
          id: string;
          pantry_id: string;
          token: string;
          email: string | null;
          created_by: string;
          status: "pendiente" | "aceptada" | "expirada";
          expires_at: string;
          accepted_by: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["invitations"]["Row"]>;
        Update: Partial<Database["public"]["Tables"]["invitations"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "invitations_pantry_id_fkey";
            columns: ["pantry_id"];
            isOneToOne: false;
            referencedRelation: "pantries";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          id: string;
          nombre: string;
          pantry_id: string | null;
          es_predefinida: boolean;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["categories"]["Row"]>;
        Update: Partial<Database["public"]["Tables"]["categories"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "categories_pantry_id_fkey";
            columns: ["pantry_id"];
            isOneToOne: false;
            referencedRelation: "pantries";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          id: string;
          pantry_id: string;
          nombre: string;
          category_id: string | null;
          cantidad: number;
          unidad: "unidad" | "g" | "kg" | "ml" | "l";
          umbral_alerta: number | null;
          ubicacion: "heladera" | "alacena" | null;
          fecha_vencimiento: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["products"]["Row"]>;
        Update: Partial<Database["public"]["Tables"]["products"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "products_pantry_id_fkey";
            columns: ["pantry_id"];
            isOneToOne: false;
            referencedRelation: "pantries";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      opened_products: {
        Row: {
          id: string;
          product_id: string;
          fecha_apertura: string;
          ubicacion: "heladera" | "alacena";
          fecha_vencimiento_estimada: string | null;
          fuente_estimacion: "usuario" | "inferida";
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["opened_products"]["Row"]> & { product_id: string };
        Update: Partial<Database["public"]["Tables"]["opened_products"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "opened_products_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: true;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      category_durations: {
        Row: {
          id: string;
          category_id: string | null;
          patron_nombre: string | null;
          dias_duracion: number;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["category_durations"]["Row"]>;
        Update: Partial<Database["public"]["Tables"]["category_durations"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "category_durations_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      create_pantry: {
        Args: { p_nombre: string };
        Returns: string;
      };
      create_invitation: {
        Args: { p_pantry_id: string; p_email?: string | null };
        Returns: { id: string; token: string; expires_at: string }[];
      };
      accept_invitation: {
        Args: { p_token: string };
        Returns: string;
      };
      adjust_product_quantity: {
        Args: { p_product_id: string; p_delta: number };
        Returns: number;
      };
    };
  };
};
