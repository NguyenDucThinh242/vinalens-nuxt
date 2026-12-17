export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      admins: {
        Row: {
          user_id: string
        }
        Insert: {
          user_id: string
        }
        Update: {
          user_id?: string
        }
        Relationships: []
      }
      businesses: {
        Row: {
          id: number
          owner_id: string | null
          name: string
          slug: string
          sector: string
          logo_url: string | null
          cover_url: string | null
          gallery: NonNullable<Json>
          description: string
          province: string
          region: string
          address: string
          geo_lat: number | null
          geo_lng: number | null
          nearby_area: string
          contact_phone: string | null
          contact_email: string | null
          website_url: string | null
          amenities: NonNullable<Json>
          status: "pending" | "approved"
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: never
          owner_id?: string | null
          name: string
          slug: string
          sector?: string
          logo_url?: string | null
          cover_url?: string | null
          gallery?: NonNullable<Json>
          description?: string
          province: string
          region?: string
          address?: string
          geo_lat?: number | null
          geo_lng?: number | null
          nearby_area?: string
          contact_phone?: string | null
          contact_email?: string | null
          website_url?: string | null
          amenities?: NonNullable<Json>
          status?: "pending" | "approved"
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: never
          owner_id?: string | null
          name?: string
          slug?: string
          sector?: string
          logo_url?: string | null
          cover_url?: string | null
          gallery?: NonNullable<Json>
          description?: string
          province?: string
          region?: string
          address?: string
          geo_lat?: number | null
          geo_lng?: number | null
          nearby_area?: string
          contact_phone?: string | null
          contact_email?: string | null
          website_url?: string | null
          amenities?: NonNullable<Json>
          status?: "pending" | "approved"
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      business_offerings: {
        Row: {
          id: number
          business_id: number
          name: string
          description: string
          price: number
          unit: string
          image_url: string | null
          sort_order: number
          created_at: string
        }
        Insert: {
          id?: never
          business_id: number
          name: string
          description?: string
          price?: number
          unit?: string
          image_url?: string | null
          sort_order?: number
          created_at?: string
        }
        Update: {
          id?: never
          business_id?: number
          name?: string
          description?: string
          price?: number
          unit?: string
          image_url?: string | null
          sort_order?: number
          created_at?: string
        }
        Relationships: []
      }
      business_reviews: {
        Row: {
          id: number
          business_id: number
          user_id: string
          author_name: string
          rating: number
          comment: string
          created_at: string
        }
        Insert: {
          id?: never
          business_id: number
          user_id: string
          author_name: string
          rating: number
          comment: string
          created_at?: string
        }
        Update: {
          id?: never
          business_id?: number
          user_id?: string
          author_name?: string
          rating?: number
          comment?: string
          created_at?: string
        }
        Relationships: []
      }
      posts: {
        Row: {
          author_name: string
          business_id: number | null
          category: string
          created_at: string
          credit: string | null
          description: string
          id: number
          image_effect: string
          image_url: string
          images: NonNullable<Json>
          is_published: boolean
          license: string | null
          location: string
          province: string | null
          region: string
          slug: string
          source_url: string | null
          title: string
          user_id: string | null
        }
        Insert: {
          author_name: string
          business_id?: number | null
          category: string
          created_at?: string
          credit?: string | null
          description: string
          id?: never
          image_effect?: string
          image_url: string
          images?: NonNullable<Json>
          is_published?: boolean
          license?: string | null
          location: string
          province?: string | null
          region: string
          slug: string
          source_url?: string | null
          title: string
          user_id?: string | null
        }
        Update: {
          author_name?: string
          business_id?: number | null
          category?: string
          created_at?: string
          credit?: string | null
          description?: string
          id?: never
          image_effect?: string
          image_url?: string
          images?: NonNullable<Json>
          is_published?: boolean
          license?: string | null
          location?: string
          province?: string | null
          region?: string
          slug?: string
          source_url?: string | null
          title?: string
          user_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          id: string
          role: "traveler" | "business"
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          role?: "traveler" | "business"
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          role?: "traveler" | "business"
          updated_at?: string
        }
        Relationships: []
      }
      saved_pins: {
        Row: {
          created_at: string
          id: number
          post_id: number
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: never
          post_id: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: never
          post_id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_pins_post_id_fkey"
            columns: [
              "post_id",
            ]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: [
              "id",
            ]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_business_or_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
