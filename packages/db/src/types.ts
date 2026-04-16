/**
 * Tipos do schema Supabase.
 *
 * Placeholder manual até `pnpm --filter @prumum/db types:generate` rodar
 * (requer `supabase link`). Quando rodar, mover o conteúdo de
 * types.generated.ts pra cá ou re-exportar dele em src/index.ts.
 *
 * Estrutura inlinada (sem intersection types) pra não confundir a inferência
 * do PostgrestJs v2.
 */

export type Json = string | number | boolean | null | { [k: string]: Json } | Json[];

// Enums do schema
export type UserStatus = 'active' | 'inactive' | 'blocked';
export type CompanyStatus = 'trial' | 'active' | 'inactive' | 'suspended' | 'cancelled';
export type CompanyPlan = 'pilot' | 'starter' | 'pro' | 'enterprise';
export type MembershipRole = 'owner' | 'admin' | 'member';
export type MembershipStatus = 'pending' | 'active' | 'revoked';
export type InviteKind = 'team' | 'client';
export type InviteStatus = 'pending' | 'accepted' | 'expired' | 'cancelled';
export type ClientStatus = 'active' | 'inactive';
export type ClientAccessRole = 'client_viewer';
export type ClientAccessStatus = 'pending' | 'active' | 'revoked';
export type ProjectStatus = 'draft' | 'active' | 'paused' | 'completed' | 'archived';
export type StageStatus = 'pending' | 'in_progress' | 'done';
export type FileVisibility = 'internal' | 'client';

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          name: string;
          email: string;
          email_verified_at: string | null;
          status: UserStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          name: string;
          email: string;
          email_verified_at?: string | null;
          status?: UserStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          email?: string;
          email_verified_at?: string | null;
          status?: UserStatus;
          updated_at?: string;
        };
        Relationships: [];
      };

      companies: {
        Row: {
          id: string;
          name: string;
          slug: string;
          cnpj: string | null;
          phone: string | null;
          status: CompanyStatus;
          plan: CompanyPlan;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          cnpj?: string | null;
          phone?: string | null;
          status?: CompanyStatus;
          plan?: CompanyPlan;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          slug?: string;
          cnpj?: string | null;
          phone?: string | null;
          status?: CompanyStatus;
          plan?: CompanyPlan;
          updated_at?: string;
        };
        Relationships: [];
      };

      memberships: {
        Row: {
          id: string;
          user_id: string;
          company_id: string;
          role: MembershipRole;
          status: MembershipStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          company_id: string;
          role?: MembershipRole;
          status?: MembershipStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          role?: MembershipRole;
          status?: MembershipStatus;
          updated_at?: string;
        };
        Relationships: [];
      };

      invites: {
        Row: {
          id: string;
          company_id: string;
          email: string;
          kind: InviteKind;
          role: MembershipRole | null;
          client_id: string | null;
          token: string;
          status: InviteStatus;
          expires_at: string;
          accepted_at: string | null;
          invited_by_user_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          email: string;
          kind: InviteKind;
          role?: MembershipRole | null;
          client_id?: string | null;
          token: string;
          status?: InviteStatus;
          expires_at?: string;
          accepted_at?: string | null;
          invited_by_user_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: InviteStatus;
          accepted_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };

      clients: {
        Row: {
          id: string;
          company_id: string;
          name: string;
          email: string | null;
          phone: string | null;
          document: string | null;
          status: ClientStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          name: string;
          email?: string | null;
          phone?: string | null;
          document?: string | null;
          status?: ClientStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          email?: string | null;
          phone?: string | null;
          document?: string | null;
          status?: ClientStatus;
          updated_at?: string;
        };
        Relationships: [];
      };

      client_access: {
        Row: {
          id: string;
          company_id: string;
          client_id: string;
          user_id: string;
          access_role: ClientAccessRole;
          status: ClientAccessStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          client_id: string;
          user_id: string;
          access_role?: ClientAccessRole;
          status?: ClientAccessStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          access_role?: ClientAccessRole;
          status?: ClientAccessStatus;
          updated_at?: string;
        };
        Relationships: [];
      };

      projects: {
        Row: {
          id: string;
          company_id: string;
          client_id: string;
          name: string;
          status: ProjectStatus;
          started_at: string | null;
          due_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          client_id: string;
          name: string;
          status?: ProjectStatus;
          started_at?: string | null;
          due_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          status?: ProjectStatus;
          started_at?: string | null;
          due_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };

      project_stages: {
        Row: {
          id: string;
          project_id: string;
          name: string;
          order_index: number;
          status: StageStatus;
          due_at: string | null;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          project_id: string;
          name: string;
          order_index: number;
          status?: StageStatus;
          due_at?: string | null;
          completed_at?: string | null;
        };
        Update: {
          name?: string;
          order_index?: number;
          status?: StageStatus;
          due_at?: string | null;
          completed_at?: string | null;
        };
        Relationships: [];
      };

      project_files: {
        Row: {
          id: string;
          project_id: string;
          bucket_path: string;
          label: string;
          visibility: FileVisibility;
          created_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          bucket_path: string;
          label: string;
          visibility?: FileVisibility;
          created_at?: string;
        };
        Update: {
          label?: string;
          visibility?: FileVisibility;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      current_user_company_ids: {
        Args: Record<string, never>;
        Returns: string[];
      };
      current_user_role_in: {
        Args: { company: string };
        Returns: MembershipRole | null;
      };
      current_user_client_ids: {
        Args: Record<string, never>;
        Returns: string[];
      };
    };
    Enums: Record<string, never>;
  };
}

export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row'];

export type Enums<T extends string> = T extends keyof Database['public']['Enums']
  ? Database['public']['Enums'][T]
  : never;
