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
export type CompanyPlan = 'free' | 'trial' | 'starter' | 'pro' | 'enterprise';
export type MembershipRole = 'owner' | 'admin' | 'manager' | 'member';
export type MembershipStatus = 'pending' | 'active' | 'revoked';
export type InviteKind = 'team' | 'client';
export type InviteStatus = 'pending' | 'accepted' | 'expired' | 'cancelled';
export type ClientStatus = 'active' | 'inactive';
export type ClientAccessRole = 'client_viewer';
export type ClientAccessStatus = 'pending' | 'active' | 'revoked';
export type ProjectStatus = 'draft' | 'active' | 'paused' | 'completed' | 'archived';
export type StageStatus = 'pending' | 'in_progress' | 'done';
export type Priority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskStatus = 'todo' | 'doing' | 'done' | 'blocked';
export type MeetingKind = 'meeting' | 'visit';
export type MeetingStatus = 'scheduled' | 'done' | 'cancelled';
export type FileVisibility = 'internal' | 'client';
export type PortalSectionType = 'deliveries' | 'journal' | 'images' | 'shopping_list' | 'client_manual' | 'construction_manual';
export type DeliveryContentType = 'file' | 'image' | 'pdf' | 'spreadsheet' | 'link' | 'rich_text';
export type GuideType = 'client_manual' | 'construction_manual';

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          name: string;
          email: string;
          email_verified_at: string | null;
          avatar_url: string | null;
          phone: string | null;
          birthday: string | null;
          bio: string | null;
          title: string | null;
          address_zip: string | null;
          address_street: string | null;
          address_number: string | null;
          address_neighborhood: string | null;
          address_city: string | null;
          address_state: string | null;
          is_superadmin: boolean;
          status: UserStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          name: string;
          email: string;
          email_verified_at?: string | null;
          avatar_url?: string | null;
          phone?: string | null;
          birthday?: string | null;
          bio?: string | null;
          title?: string | null;
          address_zip?: string | null;
          address_street?: string | null;
          address_number?: string | null;
          address_neighborhood?: string | null;
          address_city?: string | null;
          address_state?: string | null;
          status?: UserStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          email?: string;
          email_verified_at?: string | null;
          avatar_url?: string | null;
          phone?: string | null;
          birthday?: string | null;
          bio?: string | null;
          title?: string | null;
          address_zip?: string | null;
          address_street?: string | null;
          address_number?: string | null;
          address_neighborhood?: string | null;
          address_city?: string | null;
          address_state?: string | null;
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
          email: string | null;
          website: string | null;
          logo_url: string | null;
          address_zip: string | null;
          address_street: string | null;
          address_number: string | null;
          address_neighborhood: string | null;
          address_city: string | null;
          address_state: string | null;
          is_ambassador: boolean;
          ambassador_coupon_id: string | null;
          notify_client_on_new_item: boolean;
          default_project_duration_days: number | null;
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
          email?: string | null;
          website?: string | null;
          logo_url?: string | null;
          address_zip?: string | null;
          address_street?: string | null;
          address_number?: string | null;
          address_neighborhood?: string | null;
          address_city?: string | null;
          address_state?: string | null;
          is_ambassador?: boolean;
          ambassador_coupon_id?: string | null;
          notify_client_on_new_item?: boolean;
          default_project_duration_days?: number | null;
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
          email?: string | null;
          website?: string | null;
          logo_url?: string | null;
          address_zip?: string | null;
          address_street?: string | null;
          address_number?: string | null;
          address_neighborhood?: string | null;
          address_city?: string | null;
          address_state?: string | null;
          is_ambassador?: boolean;
          ambassador_coupon_id?: string | null;
          notify_client_on_new_item?: boolean;
          default_project_duration_days?: number | null;
          status?: CompanyStatus;
          plan?: CompanyPlan;
          updated_at?: string;
        };
        Relationships: [];
      };

      subscriptions: {
        Row: {
          id: string;
          company_id: string;
          asaas_customer_id: string | null;
          asaas_subscription_id: string | null;
          plan: CompanyPlan;
          status: string;
          billing_type: string | null;
          value: number | null;
          next_due_date: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          asaas_customer_id?: string | null;
          asaas_subscription_id?: string | null;
          plan?: CompanyPlan;
          status?: string;
          billing_type?: string | null;
          value?: number | null;
          next_due_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          company_id?: string;
          asaas_customer_id?: string | null;
          asaas_subscription_id?: string | null;
          plan?: CompanyPlan;
          status?: string;
          billing_type?: string | null;
          value?: number | null;
          next_due_date?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };

      payments: {
        Row: {
          id: string;
          company_id: string;
          subscription_id: string | null;
          asaas_payment_id: string | null;
          status: string;
          billing_type: string | null;
          value: number;
          net_value: number | null;
          due_date: string | null;
          payment_date: string | null;
          invoice_url: string | null;
          bank_slip_url: string | null;
          pix_qr_code: string | null;
          pix_copy_paste: string | null;
          description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          subscription_id?: string | null;
          asaas_payment_id?: string | null;
          status?: string;
          billing_type?: string | null;
          value: number;
          net_value?: number | null;
          due_date?: string | null;
          payment_date?: string | null;
          invoice_url?: string | null;
          bank_slip_url?: string | null;
          pix_qr_code?: string | null;
          pix_copy_paste?: string | null;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          company_id?: string;
          subscription_id?: string | null;
          asaas_payment_id?: string | null;
          status?: string;
          billing_type?: string | null;
          value?: number;
          net_value?: number | null;
          due_date?: string | null;
          payment_date?: string | null;
          invoice_url?: string | null;
          bank_slip_url?: string | null;
          pix_qr_code?: string | null;
          pix_copy_paste?: string | null;
          description?: string | null;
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
          label: string | null;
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
          label?: string | null;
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
          label?: string | null;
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
          birthday: string | null;
          billing_zip: string | null;
          billing_street: string | null;
          billing_number: string | null;
          billing_neighborhood: string | null;
          billing_city: string | null;
          billing_state: string | null;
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
          birthday?: string | null;
          billing_zip?: string | null;
          billing_street?: string | null;
          billing_number?: string | null;
          billing_neighborhood?: string | null;
          billing_city?: string | null;
          billing_state?: string | null;
          status?: ClientStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          email?: string | null;
          phone?: string | null;
          document?: string | null;
          birthday?: string | null;
          billing_zip?: string | null;
          billing_street?: string | null;
          billing_number?: string | null;
          billing_neighborhood?: string | null;
          billing_city?: string | null;
          billing_state?: string | null;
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
          label: string | null;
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
          label?: string | null;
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
          address_zip: string | null;
          address_street: string | null;
          address_number: string | null;
          address_neighborhood: string | null;
          address_city: string | null;
          address_state: string | null;
          status: ProjectStatus;
          started_at: string | null;
          due_at: string | null;
          current_stage_id: string | null;
          project_type: string | null;
          priority: Priority;
          construction_starts_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          client_id: string;
          name: string;
          address_zip?: string | null;
          address_street?: string | null;
          address_number?: string | null;
          address_neighborhood?: string | null;
          address_city?: string | null;
          address_state?: string | null;
          status?: ProjectStatus;
          started_at?: string | null;
          due_at?: string | null;
          current_stage_id?: string | null;
          project_type?: string | null;
          priority?: Priority;
          construction_starts_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          address_zip?: string | null;
          address_street?: string | null;
          address_number?: string | null;
          address_neighborhood?: string | null;
          address_city?: string | null;
          address_state?: string | null;
          status?: ProjectStatus;
          started_at?: string | null;
          due_at?: string | null;
          current_stage_id?: string | null;
          project_type?: string | null;
          priority?: string;
          construction_starts_at?: string | null;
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
          approval_status: string | null;
          approval_deadline: string | null;
          approved_at: string | null;
          approved_by_user_id: string | null;
        };
        Insert: {
          id?: string;
          project_id: string;
          name: string;
          order_index: number;
          status?: StageStatus;
          due_at?: string | null;
          completed_at?: string | null;
          approval_status?: string | null;
          approval_deadline?: string | null;
          approved_at?: string | null;
          approved_by_user_id?: string | null;
        };
        Update: {
          name?: string;
          order_index?: number;
          status?: StageStatus;
          due_at?: string | null;
          completed_at?: string | null;
          approval_status?: string | null;
          approval_deadline?: string | null;
          approved_at?: string | null;
          approved_by_user_id?: string | null;
        };
        Relationships: [];
      };

      project_stage_services: {
        Row: {
          id: string;
          stage_id: string;
          service_id: string;
          company_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          stage_id: string;
          service_id: string;
          company_id: string;
          created_at?: string;
        };
        Update: {
          stage_id?: string;
          service_id?: string;
          company_id?: string;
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

      project_client_portal_sections: {
        Row: {
          id: string;
          company_id: string;
          project_id: string;
          type: PortalSectionType;
          title: string;
          description: string | null;
          sort_order: number;
          is_enabled: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          project_id: string;
          type: PortalSectionType;
          title: string;
          description?: string | null;
          sort_order: number;
          is_enabled?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          type?: PortalSectionType;
          title?: string;
          description?: string | null;
          sort_order?: number;
          is_enabled?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };

      project_delivery_items: {
        Row: {
          id: string;
          company_id: string;
          project_id: string;
          section_type: PortalSectionType;
          category: string | null;
          title: string;
          description: string | null;
          content_type: DeliveryContentType;
          visibility: FileVisibility;
          created_by_user_id: string | null;
          published_at: string | null;
          stage_id: string | null;
          service_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          project_id: string;
          section_type: PortalSectionType;
          category?: string | null;
          title: string;
          description?: string | null;
          content_type: DeliveryContentType;
          visibility?: FileVisibility;
          created_by_user_id?: string | null;
          published_at?: string | null;
          stage_id?: string | null;
          service_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          section_type?: PortalSectionType;
          category?: string | null;
          title?: string;
          description?: string | null;
          content_type?: DeliveryContentType;
          visibility?: FileVisibility;
          created_by_user_id?: string | null;
          published_at?: string | null;
          stage_id?: string | null;
          service_id?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };

      project_delivery_assets: {
        Row: {
          id: string;
          delivery_item_id: string;
          asset_type: DeliveryContentType;
          storage_path: string | null;
          external_url: string | null;
          text_content: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          delivery_item_id: string;
          asset_type: DeliveryContentType;
          storage_path?: string | null;
          external_url?: string | null;
          text_content?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          asset_type?: DeliveryContentType;
          storage_path?: string | null;
          external_url?: string | null;
          text_content?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };

      project_image_items: {
        Row: {
          id: string;
          company_id: string;
          project_id: string;
          category: string | null;
          title: string;
          description: string | null;
          content_type: DeliveryContentType;
          visibility: FileVisibility;
          created_by_user_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          project_id: string;
          category?: string | null;
          title: string;
          description?: string | null;
          content_type?: DeliveryContentType;
          visibility?: FileVisibility;
          created_by_user_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          category?: string | null;
          title?: string;
          description?: string | null;
          content_type?: DeliveryContentType;
          visibility?: FileVisibility;
          updated_at?: string;
        };
        Relationships: [];
      };

      project_image_assets: {
        Row: {
          id: string;
          image_item_id: string;
          asset_type: DeliveryContentType;
          storage_path: string | null;
          external_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          image_item_id: string;
          asset_type?: DeliveryContentType;
          storage_path?: string | null;
          external_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          asset_type?: DeliveryContentType;
          storage_path?: string | null;
          external_url?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };

      project_shopping_items: {
        Row: {
          id: string;
          company_id: string;
          project_id: string;
          category: string | null;
          title: string;
          description: string | null;
          content_type: DeliveryContentType;
          visibility: FileVisibility;
          created_by_user_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          project_id: string;
          category?: string | null;
          title: string;
          description?: string | null;
          content_type?: DeliveryContentType;
          visibility?: FileVisibility;
          created_by_user_id?: string | null;
        };
        Update: {
          category?: string | null;
          title?: string;
          description?: string | null;
          content_type?: DeliveryContentType;
          visibility?: FileVisibility;
        };
        Relationships: [];
      };

      project_shopping_assets: {
        Row: {
          id: string;
          shopping_item_id: string;
          asset_type: DeliveryContentType;
          storage_path: string | null;
          external_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          shopping_item_id: string;
          asset_type?: DeliveryContentType;
          storage_path?: string | null;
          external_url?: string | null;
        };
        Update: {
          asset_type?: DeliveryContentType;
          storage_path?: string | null;
          external_url?: string | null;
        };
        Relationships: [];
      };

      project_journal_entries: {
        Row: {
          id: string;
          company_id: string;
          project_id: string;
          title: string;
          content: string | null;
          visibility: FileVisibility;
          created_by_user_id: string | null;
          entry_date: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          project_id: string;
          title: string;
          content?: string | null;
          visibility?: FileVisibility;
          created_by_user_id?: string | null;
          entry_date: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          content?: string | null;
          visibility?: FileVisibility;
          created_by_user_id?: string | null;
          entry_date?: string;
          updated_at?: string;
        };
        Relationships: [];
      };

      project_client_guides: {
        Row: {
          id: string;
          company_id: string;
          project_id: string;
          guide_type: GuideType;
          title: string;
          content: string | null;
          visibility: FileVisibility;
          created_by_user_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          project_id: string;
          guide_type: GuideType;
          title: string;
          content?: string | null;
          visibility?: FileVisibility;
          created_by_user_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          guide_type?: GuideType;
          title?: string;
          content?: string | null;
          visibility?: FileVisibility;
          created_by_user_id?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      project_rooms: {
        Row: {
          id: string;
          project_id: string;
          company_id: string;
          name: string;
          description: string | null;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          company_id: string;
          name: string;
          description?: string | null;
          sort_order?: number;
        };
        Update: {
          name?: string;
          description?: string | null;
          sort_order?: number;
        };
        Relationships: [];
      };

      company_rooms: {
        Row: {
          id: string;
          company_id: string;
          name: string;
          description: string | null;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          name: string;
          description?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          description?: string | null;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };

      company_stages: {
        Row: {
          id: string;
          company_id: string;
          name: string;
          description: string | null;
          sort_order: number;
          project_status_on_enter: ProjectStatus;
          is_visible_to_client: boolean;
          client_fallback_stage_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          name: string;
          description?: string | null;
          sort_order?: number;
          project_status_on_enter?: ProjectStatus;
          is_visible_to_client?: boolean;
          client_fallback_stage_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          description?: string | null;
          sort_order?: number;
          project_status_on_enter?: ProjectStatus;
          is_visible_to_client?: boolean;
          client_fallback_stage_id?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };

      services: {
        Row: {
          id: string;
          company_id: string | null; // NULL = serviço do sistema
          name: string;
          description: string | null;
          category: string | null;
          default_price: number | null;
          default_duration_days: number | null;
          sort_order: number;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id?: string | null;
          name: string;
          description?: string | null;
          category?: string | null;
          default_price?: number | null;
          default_duration_days?: number | null;
          sort_order?: number;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          description?: string | null;
          category?: string | null;
          default_price?: number | null;
          default_duration_days?: number | null;
          sort_order?: number;
          status?: string;
          updated_at?: string;
        };
        Relationships: [];
      };

      company_disabled_services: {
        Row: {
          company_id: string;
          service_id: string;
          disabled_at: string;
        };
        Insert: {
          company_id: string;
          service_id: string;
          disabled_at?: string;
        };
        Update: {
          disabled_at?: string;
        };
        Relationships: [];
      };

      contract_installments: {
        Row: {
          id: string;
          contract_id: string;
          company_id: string;
          description: string;
          value: number;
          due_date: string;
          status: string;
          paid_at: string | null;
          payment_method: string | null;
          notes: string | null;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          contract_id: string;
          company_id: string;
          description: string;
          value: number;
          due_date: string;
          status?: string;
          paid_at?: string | null;
          payment_method?: string | null;
          notes?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          description?: string;
          value?: number;
          due_date?: string;
          status?: string;
          paid_at?: string | null;
          payment_method?: string | null;
          notes?: string | null;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };

      contract_templates: {
        Row: {
          id: string;
          company_id: string | null;
          name: string;
          content: string;
          is_default: boolean;
          status: string;
          forked_from_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id?: string | null;
          name: string;
          content: string;
          is_default?: boolean;
          status?: string;
          forked_from_id?: string | null;
        };
        Update: {
          name?: string;
          content?: string;
          is_default?: boolean;
          status?: string;
          forked_from_id?: string | null;
        };
        Relationships: [];
      };

      contracts: {
        Row: {
          id: string;
          company_id: string;
          project_id: string;
          client_id: string;
          template_id: string | null;
          title: string;
          content: string;
          status: string;
          value: number | null;
          starts_at: string | null;
          expires_at: string | null;
          duration_months: number | null;
          paused_at: string | null;
          pause_reason: string | null;
          max_pause_months: number | null;
          signature_provider: string | null;
          signature_external_id: string | null;
          signature_status: string | null;
          signature_url: string | null;
          signed_at: string | null;
          sent_at: string | null;
          created_by_user_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          project_id: string;
          client_id: string;
          template_id?: string | null;
          title: string;
          content: string;
          status?: string;
          value?: number | null;
          starts_at?: string | null;
          expires_at?: string | null;
          duration_months?: number | null;
          paused_at?: string | null;
          pause_reason?: string | null;
          max_pause_months?: number | null;
          signature_provider?: string | null;
          signature_external_id?: string | null;
          signature_status?: string | null;
          signature_url?: string | null;
          signed_at?: string | null;
          sent_at?: string | null;
          created_by_user_id?: string | null;
        };
        Update: {
          title?: string;
          content?: string;
          status?: string;
          value?: number | null;
          template_id?: string | null;
          starts_at?: string | null;
          expires_at?: string | null;
          duration_months?: number | null;
          paused_at?: string | null;
          pause_reason?: string | null;
          max_pause_months?: number | null;
          signature_provider?: string | null;
          signature_external_id?: string | null;
          signature_status?: string | null;
          signature_url?: string | null;
          signed_at?: string | null;
          sent_at?: string | null;
        };
        Relationships: [];
      };

      contract_services: {
        Row: {
          id: string;
          contract_id: string;
          service_id: string;
          company_id: string;
          custom_name: string | null;
          custom_price: number | null;
          custom_duration_days: number | null;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          contract_id: string;
          service_id: string;
          company_id: string;
          custom_name?: string | null;
          custom_price?: number | null;
          custom_duration_days?: number | null;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          custom_name?: string | null;
          custom_price?: number | null;
          custom_duration_days?: number | null;
          sort_order?: number;
        };
        Relationships: [];
      };

      contract_addenda: {
        Row: {
          id: string;
          contract_id: string;
          company_id: string;
          title: string;
          description: string | null;
          additional_value: number | null;
          change_type: string;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          contract_id: string;
          company_id: string;
          title: string;
          description?: string | null;
          additional_value?: number | null;
          change_type?: string;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          description?: string | null;
          additional_value?: number | null;
          change_type?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [];
      };

      receipts: {
        Row: {
          id: string;
          company_id: string;
          installment_id: string | null;
          contract_id: string | null;
          number: number;
          payer_name: string;
          payer_document: string | null;
          amount: number;
          reference: string | null;
          payment_method: string | null;
          notes: string | null;
          emitted_at: string;
          created_by_user_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          installment_id?: string | null;
          contract_id?: string | null;
          number: number;
          payer_name: string;
          payer_document?: string | null;
          amount: number;
          reference?: string | null;
          payment_method?: string | null;
          notes?: string | null;
          emitted_at?: string;
          created_by_user_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          payer_name?: string;
          payer_document?: string | null;
          amount?: number;
          reference?: string | null;
          payment_method?: string | null;
          notes?: string | null;
          emitted_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };

      coupons: {
        Row: {
          id: string;
          code: string;
          owner_name: string;
          owner_email: string | null;
          owner_pix_key: string | null;
          owner_company_id: string | null;
          discount_percent: number;
          commission_percent: number;
          duration_months: number;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          owner_name: string;
          owner_email?: string | null;
          owner_pix_key?: string | null;
          owner_company_id?: string | null;
          discount_percent?: number;
          commission_percent?: number;
          duration_months?: number;
          status?: string;
        };
        Update: {
          code?: string;
          owner_name?: string;
          owner_email?: string | null;
          owner_pix_key?: string | null;
          status?: string;
        };
        Relationships: [];
      };

      tasks: {
        Row: {
          id: string;
          company_id: string;
          project_id: string;
          stage_id: string | null;
          title: string;
          description: string | null;
          assignee_user_id: string | null;
          priority: Priority;
          status: TaskStatus;
          blocked_reason: string | null;
          due_at: string | null;
          sort_order: number;
          completed_at: string | null;
          created_by_user_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          project_id: string;
          stage_id?: string | null;
          title: string;
          description?: string | null;
          assignee_user_id?: string | null;
          priority?: Priority;
          status?: TaskStatus;
          blocked_reason?: string | null;
          due_at?: string | null;
          sort_order?: number;
          completed_at?: string | null;
          created_by_user_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          description?: string | null;
          stage_id?: string | null;
          assignee_user_id?: string | null;
          priority?: Priority;
          status?: TaskStatus;
          blocked_reason?: string | null;
          due_at?: string | null;
          sort_order?: number;
          completed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };

      meetings: {
        Row: {
          id: string;
          company_id: string;
          project_id: string | null;
          kind: MeetingKind;
          title: string;
          scheduled_at: string;
          duration_minutes: number | null;
          location: string | null;
          status: MeetingStatus;
          summary: string | null;
          next_steps: string | null;
          created_by_user_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          project_id?: string | null;
          kind?: MeetingKind;
          title: string;
          scheduled_at: string;
          duration_minutes?: number | null;
          location?: string | null;
          status?: MeetingStatus;
          summary?: string | null;
          next_steps?: string | null;
          created_by_user_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          project_id?: string | null;
          kind?: MeetingKind;
          title?: string;
          scheduled_at?: string;
          duration_minutes?: number | null;
          location?: string | null;
          status?: MeetingStatus;
          summary?: string | null;
          next_steps?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };

      time_entries: {
        Row: {
          id: string;
          company_id: string;
          project_id: string;
          task_id: string | null;
          user_id: string;
          started_at: string;
          ended_at: string | null;
          duration_minutes: number | null;
          description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          project_id: string;
          task_id?: string | null;
          user_id: string;
          started_at: string;
          ended_at?: string | null;
          duration_minutes?: number | null;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          project_id?: string;
          task_id?: string | null;
          started_at?: string;
          ended_at?: string | null;
          duration_minutes?: number | null;
          description?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };

      meeting_participants: {
        Row: {
          id: string;
          meeting_id: string;
          user_id: string | null;
          client_id: string | null;
          name: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          meeting_id: string;
          user_id?: string | null;
          client_id?: string | null;
          name?: string | null;
          created_at?: string;
        };
        Update: {
          user_id?: string | null;
          client_id?: string | null;
          name?: string | null;
        };
        Relationships: [];
      };

      coupon_usages: {
        Row: {
          id: string;
          coupon_id: string;
          company_id: string;
          applied_at: string;
          expires_at: string;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          coupon_id: string;
          company_id: string;
          applied_at?: string;
          expires_at: string;
          status?: string;
        };
        Update: {
          status?: string;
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
