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
      posts: {
        Row: {
          author_name: string
          category: string
          created_at: string
          description: string
          id: number
          image_effect: string
          image_url: string
          images: NonNullable<Json>
          location: string
          province: string | null
          region: string
          slug: string
          title: string
          user_id: string | null
        }
        Insert: {
          author_name: string
          category: string
          created_at?: string
          description: string
          id?: never
          image_effect?: string
          image_url: string
          images?: NonNullable<Json>
          location: string
          province?: string | null
          region: string
          slug: string
          title: string
          user_id?: string | null
        }
        Update: {
          author_name?: string
          category?: string
          created_at?: string
          description?: string
          id?: never
          image_effect?: string
          image_url?: string
          images?: NonNullable<Json>
          location?: string
          province?: string | null
          region?: string
          slug?: string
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
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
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
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
