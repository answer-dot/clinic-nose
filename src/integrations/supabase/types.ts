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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      admin_config: {
        Row: {
          id: string
          key: string
          updated_at: string | null
          value: string
        }
        Insert: {
          id?: string
          key: string
          updated_at?: string | null
          value: string
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string | null
          value?: string
        }
        Relationships: []
      }
      banners: {
        Row: {
          created_at: string
          description: string | null
          display_order: number | null
          end_date: string | null
          id: string
          image_url: string
          is_active: boolean | null
          link_url: string | null
          mobile_image_url: string | null
          sort_order: number | null
          start_date: string | null
          subtitle: string | null
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number | null
          end_date?: string | null
          id?: string
          image_url: string
          is_active?: boolean | null
          link_url?: string | null
          mobile_image_url?: string | null
          sort_order?: number | null
          start_date?: string | null
          subtitle?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number | null
          end_date?: string | null
          id?: string
          image_url?: string
          is_active?: boolean | null
          link_url?: string | null
          mobile_image_url?: string | null
          sort_order?: number | null
          start_date?: string | null
          subtitle?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      cart_items: {
        Row: {
          added_at: string
          id: string
          product_id: string | null
          quantity: number
          updated_at: string
          user_id: string
        }
        Insert: {
          added_at?: string
          id?: string
          product_id?: string | null
          quantity?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          added_at?: string
          id?: string
          product_id?: string | null
          quantity?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cart_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          description: string | null
          display_order: number | null
          icon_url: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
          is_adult: boolean | null
          name: string
          parent_id: string | null
          path: string | null
          slug: string
          sort_order: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number | null
          icon_url?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          is_adult?: boolean | null
          name: string
          parent_id?: string | null
          path?: string | null
          slug: string
          sort_order?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number | null
          icon_url?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          is_adult?: boolean | null
          name?: string
          parent_id?: string | null
          path?: string | null
          slug?: string
          sort_order?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      creators: {
        Row: {
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
          link_url: string | null
          name: string
          sort_order: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          link_url?: string | null
          name: string
          sort_order?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          link_url?: string | null
          name?: string
          sort_order?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          banner_image_url: string | null
          created_at: string
          current_participants: number | null
          description: string | null
          detail_images: Json | null
          display_order: number | null
          end_date: string | null
          event_type: string | null
          group_buy_price: number | null
          id: string
          image_url: string | null
          is_active: boolean | null
          is_adult: boolean | null
          link_url: string | null
          product_ids: Json | null
          requirements: string | null
          sort_order: number | null
          start_date: string | null
          subtitle: string | null
          target_quantity: number | null
          title: string
          updated_at: string
        }
        Insert: {
          banner_image_url?: string | null
          created_at?: string
          current_participants?: number | null
          description?: string | null
          detail_images?: Json | null
          display_order?: number | null
          end_date?: string | null
          event_type?: string | null
          group_buy_price?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          is_adult?: boolean | null
          link_url?: string | null
          product_ids?: Json | null
          requirements?: string | null
          sort_order?: number | null
          start_date?: string | null
          subtitle?: string | null
          target_quantity?: number | null
          title: string
          updated_at?: string
        }
        Update: {
          banner_image_url?: string | null
          created_at?: string
          current_participants?: number | null
          description?: string | null
          detail_images?: Json | null
          display_order?: number | null
          end_date?: string | null
          event_type?: string | null
          group_buy_price?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          is_adult?: boolean | null
          link_url?: string | null
          product_ids?: Json | null
          requirements?: string | null
          sort_order?: number | null
          start_date?: string | null
          subtitle?: string | null
          target_quantity?: number | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      faqs: {
        Row: {
          answer: string
          category: string | null
          created_at: string
          display_order: number | null
          id: string
          is_active: boolean | null
          question: string
          sort_order: number | null
          updated_at: string
        }
        Insert: {
          answer: string
          category?: string | null
          created_at?: string
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          question: string
          sort_order?: number | null
          updated_at?: string
        }
        Update: {
          answer?: string
          category?: string | null
          created_at?: string
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          question?: string
          sort_order?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      group_buy_participants: {
        Row: {
          created_at: string
          id: string
          order_id: string | null
          product_id: string
          quantity: number
          refund_account_holder: string | null
          refund_account_number: string | null
          refund_bank_name: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          order_id?: string | null
          product_id: string
          quantity?: number
          refund_account_holder?: string | null
          refund_account_number?: string | null
          refund_bank_name?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          order_id?: string | null
          product_id?: string
          quantity?: number
          refund_account_holder?: string | null
          refund_account_number?: string | null
          refund_bank_name?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_buy_participants_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      inquiries: {
        Row: {
          admin_notes: string | null
          created_at: string
          email: string
          id: string
          is_read: boolean | null
          message: string
          name: string
          phone: string | null
          replied_at: string | null
          reply_method: string | null
          status: string
          subject: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          admin_notes?: string | null
          created_at?: string
          email: string
          id?: string
          is_read?: boolean | null
          message: string
          name: string
          phone?: string | null
          replied_at?: string | null
          reply_method?: string | null
          status?: string
          subject: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          admin_notes?: string | null
          created_at?: string
          email?: string
          id?: string
          is_read?: boolean | null
          message?: string
          name?: string
          phone?: string | null
          replied_at?: string | null
          reply_method?: string | null
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      keywords: {
        Row: {
          created_at: string
          hit_count: number | null
          id: string
          is_active: boolean | null
          is_hot: boolean | null
          is_manual: boolean | null
          is_new: boolean | null
          keyword: string
          manual_rank: number | null
          name: string | null
          sort_order: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string
          hit_count?: number | null
          id?: string
          is_active?: boolean | null
          is_hot?: boolean | null
          is_manual?: boolean | null
          is_new?: boolean | null
          keyword: string
          manual_rank?: number | null
          name?: string | null
          sort_order?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string
          hit_count?: number | null
          id?: string
          is_active?: boolean | null
          is_hot?: boolean | null
          is_manual?: boolean | null
          is_new?: boolean | null
          keyword?: string
          manual_rank?: number | null
          name?: string | null
          sort_order?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      notices: {
        Row: {
          content: string
          created_at: string
          id: string
          is_active: boolean | null
          is_important: boolean | null
          title: string
          updated_at: string
          view_count: number | null
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          is_important?: boolean | null
          title: string
          updated_at?: string
          view_count?: number | null
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          is_important?: boolean | null
          title?: string
          updated_at?: string
          view_count?: number | null
        }
        Relationships: []
      }
      orders: {
        Row: {
          created_at: string
          customer_address: string | null
          customer_name: string | null
          customer_phone: string | null
          customs_code: string | null
          delivered_at: string | null
          delivery_message: string | null
          id: string
          is_read: boolean | null
          items: Json
          order_number: string
          payment_method: string | null
          payment_status: string | null
          product_id: string | null
          product_image: string | null
          product_name: string | null
          quantity: number | null
          recipient_address: string | null
          recipient_address_detail: string | null
          recipient_name: string | null
          recipient_phone: string | null
          recipient_postal_code: string | null
          refund_account_holder: string | null
          refund_account_number: string | null
          refund_bank_name: string | null
          shipped_at: string | null
          shipping_fee: number | null
          status: string
          total_amount: number
          tracking_number: string | null
          unit_price: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          customer_address?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          customs_code?: string | null
          delivered_at?: string | null
          delivery_message?: string | null
          id?: string
          is_read?: boolean | null
          items?: Json
          order_number: string
          payment_method?: string | null
          payment_status?: string | null
          product_id?: string | null
          product_image?: string | null
          product_name?: string | null
          quantity?: number | null
          recipient_address?: string | null
          recipient_address_detail?: string | null
          recipient_name?: string | null
          recipient_phone?: string | null
          recipient_postal_code?: string | null
          refund_account_holder?: string | null
          refund_account_number?: string | null
          refund_bank_name?: string | null
          shipped_at?: string | null
          shipping_fee?: number | null
          status?: string
          total_amount?: number
          tracking_number?: string | null
          unit_price?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          customer_address?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          customs_code?: string | null
          delivered_at?: string | null
          delivery_message?: string | null
          id?: string
          is_read?: boolean | null
          items?: Json
          order_number?: string
          payment_method?: string | null
          payment_status?: string | null
          product_id?: string | null
          product_image?: string | null
          product_name?: string | null
          quantity?: number | null
          recipient_address?: string | null
          recipient_address_detail?: string | null
          recipient_name?: string | null
          recipient_phone?: string | null
          recipient_postal_code?: string | null
          refund_account_holder?: string | null
          refund_account_number?: string | null
          refund_bank_name?: string | null
          shipped_at?: string | null
          shipping_fee?: number | null
          status?: string
          total_amount?: number
          tracking_number?: string | null
          unit_price?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      point_transactions: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          id: string
          order_id: string | null
          type: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          description?: string | null
          id?: string
          order_id?: string | null
          type: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          id?: string
          order_id?: string | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "point_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      popular_categories: {
        Row: {
          category_id: string | null
          created_at: string
          display_order: number | null
          id: string
          is_active: boolean | null
          name: string | null
          sort_order: number | null
        }
        Insert: {
          category_id?: string | null
          created_at?: string
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          name?: string | null
          sort_order?: number | null
        }
        Update: {
          category_id?: string | null
          created_at?: string
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          name?: string | null
          sort_order?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "popular_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          badge: string | null
          brand: string | null
          category: string | null
          category_id: string | null
          cost_price: number | null
          created_at: string
          description: string | null
          description_images: Json | null
          description_text: string | null
          detail_content: string | null
          discount: number | null
          discount_rate: number | null
          group_buy_current_participants: number | null
          group_buy_end_date: string | null
          group_buy_price: number | null
          group_buy_start_date: string | null
          group_buy_target: number | null
          id: string
          image_url: string | null
          images: string[] | null
          is_active: boolean | null
          is_adult: boolean | null
          is_best: boolean | null
          is_group_buy: boolean | null
          is_new: boolean | null
          is_sale: boolean | null
          name: string
          options: Json | null
          original_price: number | null
          price: number
          reviews: number | null
          sale_price: number | null
          shipping_info: string | null
          slug: string
          sort_order: number | null
          stock: number | null
          tags: string[] | null
          updated_at: string
          view_count: number | null
        }
        Insert: {
          badge?: string | null
          brand?: string | null
          category?: string | null
          category_id?: string | null
          cost_price?: number | null
          created_at?: string
          description?: string | null
          description_images?: Json | null
          description_text?: string | null
          detail_content?: string | null
          discount?: number | null
          discount_rate?: number | null
          group_buy_current_participants?: number | null
          group_buy_end_date?: string | null
          group_buy_price?: number | null
          group_buy_start_date?: string | null
          group_buy_target?: number | null
          id?: string
          image_url?: string | null
          images?: string[] | null
          is_active?: boolean | null
          is_adult?: boolean | null
          is_best?: boolean | null
          is_group_buy?: boolean | null
          is_new?: boolean | null
          is_sale?: boolean | null
          name: string
          options?: Json | null
          original_price?: number | null
          price?: number
          reviews?: number | null
          sale_price?: number | null
          shipping_info?: string | null
          slug: string
          sort_order?: number | null
          stock?: number | null
          tags?: string[] | null
          updated_at?: string
          view_count?: number | null
        }
        Update: {
          badge?: string | null
          brand?: string | null
          category?: string | null
          category_id?: string | null
          cost_price?: number | null
          created_at?: string
          description?: string | null
          description_images?: Json | null
          description_text?: string | null
          detail_content?: string | null
          discount?: number | null
          discount_rate?: number | null
          group_buy_current_participants?: number | null
          group_buy_end_date?: string | null
          group_buy_price?: number | null
          group_buy_start_date?: string | null
          group_buy_target?: number | null
          id?: string
          image_url?: string | null
          images?: string[] | null
          is_active?: boolean | null
          is_adult?: boolean | null
          is_best?: boolean | null
          is_group_buy?: boolean | null
          is_new?: boolean | null
          is_sale?: boolean | null
          name?: string
          options?: Json | null
          original_price?: number | null
          price?: number
          reviews?: number | null
          sale_price?: number | null
          shipping_info?: string | null
          slug?: string
          sort_order?: number | null
          stock?: number | null
          tags?: string[] | null
          updated_at?: string
          view_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          id: string
          is_admin: boolean | null
          is_adult: boolean
          name: string | null
          phone: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          id?: string
          is_admin?: boolean | null
          is_adult?: boolean
          name?: string | null
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          id?: string
          is_admin?: boolean | null
          is_adult?: boolean
          name?: string | null
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          content: string | null
          created_at: string
          id: string
          images: string[] | null
          is_active: boolean | null
          order_id: string | null
          points_awarded: number | null
          product_id: string | null
          rating: number
          tags: string[] | null
          updated_at: string
          user_id: string
        }
        Insert: {
          content?: string | null
          created_at?: string
          id?: string
          images?: string[] | null
          is_active?: boolean | null
          order_id?: string | null
          points_awarded?: number | null
          product_id?: string | null
          rating?: number
          tags?: string[] | null
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string | null
          created_at?: string
          id?: string
          images?: string[] | null
          is_active?: boolean | null
          order_id?: string | null
          points_awarded?: number | null
          product_id?: string | null
          rating?: number
          tags?: string[] | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      site_settings: {
        Row: {
          created_at: string
          description: string | null
          id: string
          key: string
          updated_at: string
          value: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          key: string
          updated_at?: string
          value?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          key?: string
          updated_at?: string
          value?: string | null
        }
        Relationships: []
      }
      user_coupons: {
        Row: {
          coupon_name: string
          coupon_type: string
          created_at: string
          discount_amount: number
          expires_at: string | null
          id: string
          is_used: boolean
          used_at: string | null
          user_id: string
        }
        Insert: {
          coupon_name: string
          coupon_type?: string
          created_at?: string
          discount_amount?: number
          expires_at?: string | null
          id?: string
          is_used?: boolean
          used_at?: string | null
          user_id: string
        }
        Update: {
          coupon_name?: string
          coupon_type?: string
          created_at?: string
          discount_amount?: number
          expires_at?: string | null
          id?: string
          is_used?: boolean
          used_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_payment_methods: {
        Row: {
          card_brand: string | null
          card_last_four: string
          card_name: string
          created_at: string
          id: string
          is_default: boolean | null
          is_last_used: boolean | null
          updated_at: string
          user_id: string
        }
        Insert: {
          card_brand?: string | null
          card_last_four: string
          card_name: string
          created_at?: string
          id?: string
          is_default?: boolean | null
          is_last_used?: boolean | null
          updated_at?: string
          user_id: string
        }
        Update: {
          card_brand?: string | null
          card_last_four?: string
          card_name?: string
          created_at?: string
          id?: string
          is_default?: boolean | null
          is_last_used?: boolean | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_points: {
        Row: {
          balance: number
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          balance?: number
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
