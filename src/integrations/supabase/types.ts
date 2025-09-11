export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "12.2.3 (519615d)"
  }
  public: {
    Tables: {
      analytics_events: {
        Row: {
          created_at: string
          device_type: string | null
          event_data: Json
          event_type: string
          id: string
          ip_address: unknown | null
          page_url: string | null
          referrer: string | null
          session_id: string | null
          updated_at: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          device_type?: string | null
          event_data?: Json
          event_type: string
          id?: string
          ip_address?: unknown | null
          page_url?: string | null
          referrer?: string | null
          session_id?: string | null
          updated_at?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          device_type?: string | null
          event_data?: Json
          event_type?: string
          id?: string
          ip_address?: unknown | null
          page_url?: string | null
          referrer?: string | null
          session_id?: string | null
          updated_at?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          changed_fields: string[] | null
          context: Json | null
          id: string
          ip_address: unknown | null
          new_values: Json | null
          old_values: Json | null
          performed_at: string | null
          performed_by: string | null
          record_id: string
          session_info: Json | null
          table_name: string
          user_agent: string | null
        }
        Insert: {
          action: string
          changed_fields?: string[] | null
          context?: Json | null
          id?: string
          ip_address?: unknown | null
          new_values?: Json | null
          old_values?: Json | null
          performed_at?: string | null
          performed_by?: string | null
          record_id: string
          session_info?: Json | null
          table_name: string
          user_agent?: string | null
        }
        Update: {
          action?: string
          changed_fields?: string[] | null
          context?: Json | null
          id?: string
          ip_address?: unknown | null
          new_values?: Json | null
          old_values?: Json | null
          performed_at?: string | null
          performed_by?: string | null
          record_id?: string
          session_info?: Json | null
          table_name?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      cake_decorations: {
        Row: {
          additional_price: number
          available: boolean
          created_at: string | null
          id: string
          image_url: string | null
          Image_url: string | null
          is_special: boolean
          name: string
          number_colors: number | null
          order_index: number
          seller: string | null
          supplier_id: string | null
        }
        Insert: {
          additional_price?: number
          available?: boolean
          created_at?: string | null
          id?: string
          image_url?: string | null
          Image_url?: string | null
          is_special?: boolean
          name: string
          number_colors?: number | null
          order_index?: number
          seller?: string | null
          supplier_id?: string | null
        }
        Update: {
          additional_price?: number
          available?: boolean
          created_at?: string | null
          id?: string
          image_url?: string | null
          Image_url?: string | null
          is_special?: boolean
          name?: string
          number_colors?: number | null
          order_index?: number
          seller?: string | null
          supplier_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cake_decorations_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cake_decorations_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers_public"
            referencedColumns: ["id"]
          },
        ]
      }
      cake_fillings: {
        Row: {
          additional_price: number
          available: boolean
          created_at: string | null
          filling_type: string
          id: string
          name: string
          order_index: number
          seller: string | null
          supplier_id: string | null
        }
        Insert: {
          additional_price?: number
          available?: boolean
          created_at?: string | null
          filling_type: string
          id?: string
          name: string
          order_index?: number
          seller?: string | null
          supplier_id?: string | null
        }
        Update: {
          additional_price?: number
          available?: boolean
          created_at?: string | null
          filling_type?: string
          id?: string
          name?: string
          order_index?: number
          seller?: string | null
          supplier_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cake_fillings_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cake_fillings_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers_public"
            referencedColumns: ["id"]
          },
        ]
      }
      cake_flavors: {
        Row: {
          additional_price: number
          available: boolean
          created_at: string | null
          id: string
          is_premium: boolean
          name: string
          order_index: number
          seller: string | null
          supplier_id: string | null
        }
        Insert: {
          additional_price?: number
          available?: boolean
          created_at?: string | null
          id?: string
          is_premium?: boolean
          name: string
          order_index?: number
          seller?: string | null
          supplier_id?: string | null
        }
        Update: {
          additional_price?: number
          available?: boolean
          created_at?: string | null
          id?: string
          is_premium?: boolean
          name?: string
          order_index?: number
          seller?: string | null
          supplier_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cake_flavors_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cake_flavors_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers_public"
            referencedColumns: ["id"]
          },
        ]
      }
      cake_sizes: {
        Row: {
          base_price: number
          id: string
          name: string
          order_index: number
          seller: string | null
          serves: string | null
          subtitle: string | null
          supplier_id: string | null
          weight_kg: number | null
        }
        Insert: {
          base_price?: number
          id: string
          name: string
          order_index?: number
          seller?: string | null
          serves?: string | null
          subtitle?: string | null
          supplier_id?: string | null
          weight_kg?: number | null
        }
        Update: {
          base_price?: number
          id?: string
          name?: string
          order_index?: number
          seller?: string | null
          serves?: string | null
          subtitle?: string | null
          supplier_id?: string | null
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "cake_sizes_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cake_sizes_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers_public"
            referencedColumns: ["id"]
          },
        ]
      }
      candy_products: {
        Row: {
          created_at: string
          id: number
          image_url: string | null
          minimum_quantity: number | null
          price: number | null
          product: string | null
          seller: string | null
          size: string | null
          sub_product: string | null
          supplier_id: string | null
        }
        Insert: {
          created_at?: string
          id?: number
          image_url?: string | null
          minimum_quantity?: number | null
          price?: number | null
          product?: string | null
          seller?: string | null
          size?: string | null
          sub_product?: string | null
          supplier_id?: string | null
        }
        Update: {
          created_at?: string
          id?: number
          image_url?: string | null
          minimum_quantity?: number | null
          price?: number | null
          product?: string | null
          seller?: string | null
          size?: string | null
          sub_product?: string | null
          supplier_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "candy_products_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candy_products_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers_public"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          client_id: string
          client_unread_count: number | null
          created_at: string
          event_id: string
          id: string
          last_message_at: string | null
          status: string | null
          supplier_id: string
          supplier_unread_count: number | null
          updated_at: string
        }
        Insert: {
          client_id: string
          client_unread_count?: number | null
          created_at?: string
          event_id: string
          id?: string
          last_message_at?: string | null
          status?: string | null
          supplier_id: string
          supplier_unread_count?: number | null
          updated_at?: string
        }
        Update: {
          client_id?: string
          client_unread_count?: number | null
          created_at?: string
          event_id?: string
          id?: string
          last_message_at?: string | null
          status?: string | null
          supplier_id?: string
          supplier_unread_count?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_conversations_client"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_conversations_event"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_conversations_supplier"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_conversations_supplier"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers_public"
            referencedColumns: ["id"]
          },
        ]
      }
      decoration_products: {
        Row: {
          color: string | null
          id: string
          image_url: string | null
          material: string | null
          price: number | null
          product: string | null
          product_code: string
          seller: string | null
          size: string | null
          sub_product: string | null
          supplier_id: string | null
          units: string | null
          units_stock: number | null
        }
        Insert: {
          color?: string | null
          id?: string
          image_url?: string | null
          material?: string | null
          price?: number | null
          product?: string | null
          product_code: string
          seller?: string | null
          size?: string | null
          sub_product?: string | null
          supplier_id?: string | null
          units?: string | null
          units_stock?: number | null
        }
        Update: {
          color?: string | null
          id?: string
          image_url?: string | null
          material?: string | null
          price?: number | null
          product?: string | null
          product_code?: string
          seller?: string | null
          size?: string | null
          sub_product?: string | null
          supplier_id?: string | null
          units?: string | null
          units_stock?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "decoration_products_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "decoration_products_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers_public"
            referencedColumns: ["id"]
          },
        ]
      }
      disposable_products: {
        Row: {
          color: string | null
          created_at: string
          id: string
          image_url: string | null
          material: string | null
          price: number
          product_code: string | null
          product_id: string
          product_name: string
          seller: string | null
          size: string | null
          sub_product: string | null
          supplier_id: string | null
          units: number | null
          units_stock: number | null
          updated_at: string
        }
        Insert: {
          color?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          material?: string | null
          price: number
          product_code?: string | null
          product_id: string
          product_name: string
          seller?: string | null
          size?: string | null
          sub_product?: string | null
          supplier_id?: string | null
          units?: number | null
          units_stock?: number | null
          updated_at?: string
        }
        Update: {
          color?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          material?: string | null
          price?: number
          product_code?: string | null
          product_id?: string
          product_name?: string
          seller?: string | null
          size?: string | null
          sub_product?: string | null
          supplier_id?: string | null
          units?: number | null
          units_stock?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "disposable_products_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "disposable_products_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers_public"
            referencedColumns: ["id"]
          },
        ]
      }
      environment_variables: {
        Row: {
          created_at: string | null
          environment: string | null
          id: string
          is_active: boolean | null
          payment_token: string | null
          service_url: string | null
          token: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          environment?: string | null
          id?: string
          is_active?: boolean | null
          payment_token?: string | null
          service_url?: string | null
          token?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          environment?: string | null
          id?: string
          is_active?: boolean | null
          payment_token?: string | null
          service_url?: string | null
          token?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      event_simulations: {
        Row: {
          budget: number
          calculated_total: number | null
          cep: string | null
          contact_email: string | null
          created_at: string | null
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          event_date: string
          guests: number
          id: string
          is_active: boolean | null
          payment_status: string | null
          selected_categories: string[] | null
          selected_suppliers: Json | null
          session_info: Json | null
          status: string | null
          updated_at: string | null
          updated_by: string | null
          user_id: string | null
          version: number | null
        }
        Insert: {
          budget: number
          calculated_total?: number | null
          cep?: string | null
          contact_email?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          event_date: string
          guests: number
          id?: string
          is_active?: boolean | null
          payment_status?: string | null
          selected_categories?: string[] | null
          selected_suppliers?: Json | null
          session_info?: Json | null
          status?: string | null
          updated_at?: string | null
          updated_by?: string | null
          user_id?: string | null
          version?: number | null
        }
        Update: {
          budget?: number
          calculated_total?: number | null
          cep?: string | null
          contact_email?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          event_date?: string
          guests?: number
          id?: string
          is_active?: boolean | null
          payment_status?: string | null
          selected_categories?: string[] | null
          selected_suppliers?: Json | null
          session_info?: Json | null
          status?: string | null
          updated_at?: string | null
          updated_by?: string | null
          user_id?: string | null
          version?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "event_simulations_user_id_fkey1"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          additional_details: string | null
          address_city: string | null
          address_code: string | null
          address_complement: string | null
          address_locality: string | null
          address_location: string | null
          address_number: string | null
          address_state: string | null
          created_at: string | null
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          delivery_supplier: Json | null
          event_code: string
          event_date: string
          event_type: string
          guest_count: number
          id: string
          is_active: boolean | null
          item_stock_reserved: boolean | null
          order_payment: Json | null
          orders: string | null
          party_details: string | null
          party_name: string | null
          party_time: string | null
          party_time_supplier: string | null
          payment_installment: number | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          selected_suppliers: Json | null
          status: Database["public"]["Enums"]["event_status"]
          stock_reserved: boolean | null
          total_value: number
          type_of_event: string
          updated_at: string | null
          updated_by: string | null
          user_id: string
          version: number | null
        }
        Insert: {
          additional_details?: string | null
          address_city?: string | null
          address_code?: string | null
          address_complement?: string | null
          address_locality?: string | null
          address_location?: string | null
          address_number?: string | null
          address_state?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          delivery_supplier?: Json | null
          event_code: string
          event_date: string
          event_type: string
          guest_count: number
          id?: string
          is_active?: boolean | null
          item_stock_reserved?: boolean | null
          order_payment?: Json | null
          orders?: string | null
          party_details?: string | null
          party_name?: string | null
          party_time?: string | null
          party_time_supplier?: string | null
          payment_installment?: number | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          selected_suppliers?: Json | null
          status?: Database["public"]["Enums"]["event_status"]
          stock_reserved?: boolean | null
          total_value?: number
          type_of_event: string
          updated_at?: string | null
          updated_by?: string | null
          user_id: string
          version?: number | null
        }
        Update: {
          additional_details?: string | null
          address_city?: string | null
          address_code?: string | null
          address_complement?: string | null
          address_locality?: string | null
          address_location?: string | null
          address_number?: string | null
          address_state?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          delivery_supplier?: Json | null
          event_code?: string
          event_date?: string
          event_type?: string
          guest_count?: number
          id?: string
          is_active?: boolean | null
          item_stock_reserved?: boolean | null
          order_payment?: Json | null
          orders?: string | null
          party_details?: string | null
          party_name?: string | null
          party_time?: string | null
          party_time_supplier?: string | null
          payment_installment?: number | null
          payment_method?: Database["public"]["Enums"]["payment_method"]
          selected_suppliers?: Json | null
          status?: Database["public"]["Enums"]["event_status"]
          stock_reserved?: boolean | null
          total_value?: number
          type_of_event?: string
          updated_at?: string | null
          updated_by?: string | null
          user_id?: string
          version?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          is_read: boolean | null
          message_type: string | null
          metadata: Json | null
          sender_id: string
          sender_type: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          is_read?: boolean | null
          message_type?: string | null
          metadata?: Json | null
          sender_id: string
          sender_type: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          is_read?: boolean | null
          message_type?: string | null
          metadata?: Json | null
          sender_id?: string
          sender_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      password_reset_tokens: {
        Row: {
          created_at: string
          email: string
          expires_at: string
          id: string
          token: string
          updated_at: string
          used: boolean
          user_id: string
        }
        Insert: {
          created_at?: string
          email: string
          expires_at: string
          id?: string
          token: string
          updated_at?: string
          used?: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          token?: string
          updated_at?: string
          used?: boolean
          user_id?: string
        }
        Relationships: []
      }
      payment_api_errors: {
        Row: {
          code: string | null
          created_at: string
          custom_message: string | null
          http_status: number | null
          id: number
          message: string | null
          updated_at: string | null
        }
        Insert: {
          code?: string | null
          created_at?: string
          custom_message?: string | null
          http_status?: number | null
          id?: number
          message?: string | null
          updated_at?: string | null
        }
        Update: {
          code?: string | null
          created_at?: string
          custom_message?: string | null
          http_status?: number | null
          id?: number
          message?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          email: string | null
          full_name: string | null
          id: string
          is_active: boolean | null
          phone: string | null
          role: string | null
          updated_at: string | null
          updated_by: string | null
          version: number | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          is_active?: boolean | null
          phone?: string | null
          role?: string | null
          updated_at?: string | null
          updated_by?: string | null
          version?: number | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          is_active?: boolean | null
          phone?: string | null
          role?: string | null
          updated_at?: string | null
          updated_by?: string | null
          version?: number | null
        }
        Relationships: []
      }
      profiles_payments: {
        Row: {
          card_encrypted: string | null
          created_at: string
          deleted_at: string | null
          flag: string | null
          holder_name: string | null
          holder_tax_id: string | null
          id: string
          installments: number | null
          last_four_numers: number | null
          profiles_id: string | null
          status: string | null
          updated_at: string | null
          validate: string | null
        }
        Insert: {
          card_encrypted?: string | null
          created_at?: string
          deleted_at?: string | null
          flag?: string | null
          holder_name?: string | null
          holder_tax_id?: string | null
          id?: string
          installments?: number | null
          last_four_numers?: number | null
          profiles_id?: string | null
          status?: string | null
          updated_at?: string | null
          validate?: string | null
        }
        Update: {
          card_encrypted?: string | null
          created_at?: string
          deleted_at?: string | null
          flag?: string | null
          holder_name?: string | null
          holder_tax_id?: string | null
          id?: string
          installments?: number | null
          last_four_numers?: number | null
          profiles_id?: string | null
          status?: string | null
          updated_at?: string | null
          validate?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_payments_profiles_id_fkey"
            columns: ["profiles_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          account: string | null
          address_code: string | null
          address_name: string | null
          apresentation_home: boolean | null
          available_dates_events: Json | null
          available_events: number | null
          city: string | null
          contact_email: string | null
          contact_phone: string | null
          created_at: string | null
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          description: string | null
          document_number: string | null
          featured: boolean
          id: string
          instagram: string | null
          is_active: boolean | null
          is_approved: boolean
          legal_representative: string | null
          logo_url: string | null
          method_supplier: number
          name: string
          opening_hours: Json | null
          rejection_reason: string | null
          service_cep_ranges: Json | null
          service_type: string
          state: string | null
          store_status: Database["public"]["Enums"]["status_loja"] | null
          tax_comission: number | null
          updated_at: string | null
          updated_by: string | null
          user_id: string | null
          version: number | null
        }
        Insert: {
          account?: string | null
          address_code?: string | null
          address_name?: string | null
          apresentation_home?: boolean | null
          available_dates_events?: Json | null
          available_events?: number | null
          city?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          document_number?: string | null
          featured?: boolean
          id?: string
          instagram?: string | null
          is_active?: boolean | null
          is_approved?: boolean
          legal_representative?: string | null
          logo_url?: string | null
          method_supplier?: number
          name: string
          opening_hours?: Json | null
          rejection_reason?: string | null
          service_cep_ranges?: Json | null
          service_type: string
          state?: string | null
          store_status?: Database["public"]["Enums"]["status_loja"] | null
          tax_comission?: number | null
          updated_at?: string | null
          updated_by?: string | null
          user_id?: string | null
          version?: number | null
        }
        Update: {
          account?: string | null
          address_code?: string | null
          address_name?: string | null
          apresentation_home?: boolean | null
          available_dates_events?: Json | null
          available_events?: number | null
          city?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string | null
          document_number?: string | null
          featured?: boolean
          id?: string
          instagram?: string | null
          is_active?: boolean | null
          is_approved?: boolean
          legal_representative?: string | null
          logo_url?: string | null
          method_supplier?: number
          name?: string
          opening_hours?: Json | null
          rejection_reason?: string | null
          service_cep_ranges?: Json | null
          service_type?: string
          state?: string | null
          store_status?: Database["public"]["Enums"]["status_loja"] | null
          tax_comission?: number | null
          updated_at?: string | null
          updated_by?: string | null
          user_id?: string | null
          version?: number | null
        }
        Relationships: []
      }
      suppliers_product: {
        Row: {
          additional_item: string
          available: boolean
          category: string
          created_at: string | null
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          description: string
          event_hour_time: number | null
          id: string
          image_url: string | null
          is_active: boolean | null
          max_guests_supported: number | null
          min_guests_supported: number | null
          name: string
          necessary_items: string | null
          price: number | null
          price_additional_hour: string | null
          pricing_type: Database["public"]["Enums"]["pricing_type"] | null
          service_cep_ranges: Json | null
          special_price: Json | null
          special_pricing: boolean
          supplier_id: string | null
          time_arrival: string | null
          updated_at: string | null
          updated_by: string | null
          version: number | null
        }
        Insert: {
          additional_item: string
          available?: boolean
          category: string
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description: string
          event_hour_time?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          max_guests_supported?: number | null
          min_guests_supported?: number | null
          name: string
          necessary_items?: string | null
          price?: number | null
          price_additional_hour?: string | null
          pricing_type?: Database["public"]["Enums"]["pricing_type"] | null
          service_cep_ranges?: Json | null
          special_price?: Json | null
          special_pricing?: boolean
          supplier_id?: string | null
          time_arrival?: string | null
          updated_at?: string | null
          updated_by?: string | null
          version?: number | null
        }
        Update: {
          additional_item?: string
          available?: boolean
          category?: string
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string
          event_hour_time?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          max_guests_supported?: number | null
          min_guests_supported?: number | null
          name?: string
          necessary_items?: string | null
          price?: number | null
          price_additional_hour?: string | null
          pricing_type?: Database["public"]["Enums"]["pricing_type"] | null
          service_cep_ranges?: Json | null
          special_price?: Json | null
          special_pricing?: boolean
          supplier_id?: string | null
          time_arrival?: string | null
          updated_at?: string | null
          updated_by?: string | null
          version?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "suppliers_product_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suppliers_product_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers_public"
            referencedColumns: ["id"]
          },
        ]
      }
      tax_checkout: {
        Row: {
          created_at: string
          elo: number | null
          hiper: number | null
          id: number
          master: number | null
          others: number | null
          payment_form: string | null
          tax_pix: number | null
          tax_platform: number | null
          visa: number | null
        }
        Insert: {
          created_at?: string
          elo?: number | null
          hiper?: number | null
          id?: number
          master?: number | null
          others?: number | null
          payment_form?: string | null
          tax_pix?: number | null
          tax_platform?: number | null
          visa?: number | null
        }
        Update: {
          created_at?: string
          elo?: number | null
          hiper?: number | null
          id?: number
          master?: number | null
          others?: number | null
          payment_form?: string | null
          tax_pix?: number | null
          tax_platform?: number | null
          visa?: number | null
        }
        Relationships: []
      }
    }
    Views: {
      suppliers_public: {
        Row: {
          apresentation_home: boolean | null
          city: string | null
          created_at: string | null
          description: string | null
          featured: boolean | null
          id: string | null
          is_active: boolean | null
          is_approved: boolean | null
          logo_url: string | null
          name: string | null
          service_type: string | null
          state: string | null
        }
        Insert: {
          apresentation_home?: boolean | null
          city?: string | null
          created_at?: string | null
          description?: string | null
          featured?: boolean | null
          id?: string | null
          is_active?: boolean | null
          is_approved?: boolean | null
          logo_url?: string | null
          name?: string | null
          service_type?: string | null
          state?: string | null
        }
        Update: {
          apresentation_home?: boolean | null
          city?: string | null
          created_at?: string | null
          description?: string | null
          featured?: boolean | null
          id?: string | null
          is_active?: boolean | null
          is_approved?: boolean | null
          logo_url?: string | null
          name?: string | null
          service_type?: string | null
          state?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      ameup_tax: {
        Args: {
          card_brand: string
          installment_id: number
          supplier_ids: string[]
        }
        Returns: number
      }
      batch_mark_conversations_read: {
        Args: {
          conversation_ids: string[]
          is_supplier?: boolean
          user_uuid: string
        }
        Returns: number
      }
      calculate_guest_range: {
        Args: { price_data: Json }
        Returns: {
          max_guests: number
          min_guests: number
        }[]
      }
      can_access_simulation: {
        Args: {
          check_session_id?: string
          check_user_id?: string
          simulation_id: string
        }
        Returns: boolean
      }
      cleanup_expired_password_reset_tokens: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      create_or_get_conversation_for_supplier: {
        Args: { p_client_id: string; p_event_id: string; p_supplier_id: string }
        Returns: {
          conversation_id: string
        }[]
      }
      decrement_item_stock_for_event: {
        Args: { event_uuid: string }
        Returns: undefined
      }
      decrement_item_stock_for_event_by_supplier: {
        Args: { event_uuid: string; supplier_uuid: string }
        Returns: undefined
      }
      decrement_supplier_availability_for_event: {
        Args: { event_uuid: string }
        Returns: undefined
      }
      decrypt_sensitive_data: {
        Args: { encrypted_data: string }
        Returns: string
      }
      detect_suspicious_activity: {
        Args: Record<PropertyKey, never>
        Returns: {
          activity_type: string
          details: Json
          risk_score: number
          user_id: string
        }[]
      }
      encrypt_sensitive_data: {
        Args: { data_to_encrypt: string }
        Returns: string
      }
      fix_specific_terms: {
        Args: { input_text: string }
        Returns: string
      }
      get_analytics_summary: {
        Args: { end_date?: string; start_date?: string }
        Returns: Json
      }
      get_audit_data: {
        Args: { user_id?: string }
        Returns: Json
      }
      get_conversation_metrics: {
        Args: { user_uuid: string }
        Returns: {
          client_id: string
          client_name: string
          client_unread_count: number
          conversation_id: string
          created_at: string
          event_code: string
          event_date: string
          event_id: string
          last_message_at: string
          last_message_content: string
          status: string
          supplier_id: string
          supplier_logo: string
          supplier_name: string
          supplier_unread_count: number
          total_messages: number
          updated_at: string
        }[]
      }
      get_environment_variable: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_supplier_account: {
        Args: { supplier_uuid: string }
        Returns: string
      }
      get_supplier_change_alerts: {
        Args: { supplier_user_id: string }
        Returns: {
          after_value: string
          before_value: string
          change_type: string
          client_name: string
          created_at: string
          event_code: string
          event_id: string
          order_number: string
        }[]
      }
      get_supplier_events_with_metrics: {
        Args: { supplier_name?: string; supplier_uuid: string }
        Returns: {
          address_city: string
          address_code: string
          address_complement: string
          address_location: string
          address_number: string
          address_state: string
          client_full_name: string
          client_id: string
          client_phone: string
          delivery_supplier: Json
          event_code: string
          event_date: string
          event_id: string
          guest_count: number
          party_name: string
          party_time: string
          party_time_supplier: string
          selected_suppliers: Json
          status: string
        }[]
      }
      get_supplier_product_counts: {
        Args: { supplier_uuid: string }
        Returns: {
          category: string
          count: number
        }[]
      }
      import_disposable_products_with_uuid: {
        Args: { delimiter?: string; file_path: string; has_header?: boolean }
        Returns: undefined
      }
      increment_item_stock_for_event: {
        Args: { event_uuid: string }
        Returns: undefined
      }
      increment_item_stock_for_event_by_supplier: {
        Args: { event_uuid: string; supplier_uuid: string }
        Returns: undefined
      }
      increment_supplier_availability_for_event: {
        Args: { event_uuid: string }
        Returns: undefined
      }
      is_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_authorized_edge_function: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      log_sensitive_data_access: {
        Args: {
          access_type: string
          additional_context?: Json
          record_accessed: string
          table_accessed: string
        }
        Returns: undefined
      }
      remove_special_chars: {
        Args: { "": string }
        Returns: string
      }
      test_email_sending: {
        Args: { recipient_email: string }
        Returns: boolean
      }
      update_delivery_supplier_date: {
        Args: { delivery_date: string; event_id: string; supplier_id: string }
        Returns: undefined
      }
      update_supplier_status_and_manage_item_stock: {
        Args: { event_uuid: string; new_status: string; supplier_uuid: string }
        Returns: undefined
      }
      validate_special_price_structure: {
        Args: { price_data: Json }
        Returns: boolean
      }
    }
    Enums: {
      event_status:
        | "programado"
        | "aguardando pagamento"
        | "reprogramado"
        | "prorrogado"
        | "em preparacao"
        | "a caminho"
        | "entregue"
        | "atrasado"
        | "cancelado"
        | "finalizado"
        | "redimensionado"
      payment_method:
        | "cartao_credito"
        | "cartao_debito"
        | "pix"
        | "transferencia"
        | "dinheiro"
        | "outro"
      pricing_type: "flat_rate" | "range_based" | "custom"
      status_loja: "aberta" | "fechada"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      event_status: [
        "programado",
        "aguardando pagamento",
        "reprogramado",
        "prorrogado",
        "em preparacao",
        "a caminho",
        "entregue",
        "atrasado",
        "cancelado",
        "finalizado",
        "redimensionado",
      ],
      payment_method: [
        "cartao_credito",
        "cartao_debito",
        "pix",
        "transferencia",
        "dinheiro",
        "outro",
      ],
      pricing_type: ["flat_rate", "range_based", "custom"],
      status_loja: ["aberta", "fechada"],
    },
  },
} as const
