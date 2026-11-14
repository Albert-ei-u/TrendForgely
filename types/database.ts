export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

// Helper for the tables added in migration 000002: Insert makes everything
// optional except the listed required keys; Update makes everything optional.
type Tbl<Row, Req extends keyof Row> = {
  Row: Row
  Insert: Partial<Row> & Pick<Row, Req>
  Update: Partial<Row>
  Relationships: []
}

export type Platform = "youtube" | "tiktok" | "instagram" | "twitter" | "blog" | "podcast" | "linkedin" | "facebook"
export type AppRole = "user" | "admin" | "super_admin"

export type ProjectRow = {
  id: string
  user_id: string
  topic: string
  tone: string
  instructions: string
  platforms: string[]
  aspect: "9:16" | "1:1" | "16:9"
  insights: Json | null
  status: "draft" | "exported"
  exported_at: string | null
  created_at: string
  updated_at: string
}
export type ProjectTextRow = {
  id: string
  project_id: string
  platform: Platform
  body: string
  max_chars: number
  created_at: string
  updated_at: string
}
export type AssetRow = {
  id: string
  project_id: string
  user_id: string
  kind: "thumbnail" | "art" | "video"
  style: string | null
  storage_path: string
  mime_type: string
  bytes: number | null
  created_at: string
}
export type PurchaseRow = {
  id: string
  user_id: string
  plan_id: "single" | "pack" | "pro" | "studio"
  stripe_session_id: string
  amount_cents: number
  currency: string
  project_id: string | null
  created_at: string
}
export type CreditRow = { user_id: string; balance: number; updated_at: string }
export type UsageRow = { id: number; user_id: string | null; ip: string | null; action: "text" | "image" | "insights" | "video"; created_at: string }
export type NewsletterRow = {
  id: string
  email: string
  region: string | null
  confirmed: boolean
  unsubscribed_at: string | null
  created_at: string
}
export type AuditLogRow = {
  id: number
  actor_id: string | null
  action: string
  entity_type: string | null
  entity_id: string | null
  metadata: Json
  created_at: string
}

// Must be a `type` (not `interface`) or supabase-js infers table types as `never`.
export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          username: string
          email: string
          full_name: string | null
          avatar_url: string | null
          bio: string | null
          subscription_tier: "free" | "pro" | "studio"
          region: string | null
          role: AppRole
          stripe_customer_id: string | null
          is_verified: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          username: string
          email: string
          full_name?: string | null
          avatar_url?: string | null
          bio?: string | null
          subscription_tier?: "free" | "pro" | "studio"
          stripe_customer_id?: string | null
          is_verified?: boolean
          created_at?: string
          updated_at?: string
          role?: AppRole
        }
        Update: {
          id?: string
          username?: string
          email?: string
          full_name?: string | null
          avatar_url?: string | null
          bio?: string | null
          subscription_tier?: "free" | "pro" | "studio"
          stripe_customer_id?: string | null
          is_verified?: boolean
          created_at?: string
          updated_at?: string
          role?: AppRole
        }
        Relationships: [
          {
            foreignKeyName: "users_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      content: {
        Row: {
          id: string
          user_id: string
          title: string
          description: string | null
          content_data: Json
          thumbnail_url: string | null
          status: "draft" | "published" | "archived"
          visibility: "private" | "public" | "unlisted"
          views: number
          likes: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          description?: string | null
          content_data: Json
          thumbnail_url?: string | null
          status?: "draft" | "published" | "archived"
          visibility?: "private" | "public" | "unlisted"
          views?: number
          likes?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          description?: string | null
          content_data?: Json
          thumbnail_url?: string | null
          status?: "draft" | "published" | "archived"
          visibility?: "private" | "public" | "unlisted"
          views?: number
          likes?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      tags: {
        Row: {
          id: string
          name: string
          description: string | null
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          created_at?: string
        }
        Relationships: []
      }
      content_tags: {
        Row: {
          content_id: string
          tag_id: string
        }
        Insert: {
          content_id: string
          tag_id: string
        }
        Update: {
          content_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_tags_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: false
            referencedRelation: "content"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          }
        ]
      }
      trending_topics: {
        Row: {
          id: string
          topic: string
          score: number
          image_url: string | null
          source: string | null
          category: string | null
          metadata: Json | null
          region: string
          kind: "search" | "video" | "news" | "social" | null
          url: string | null
          searches: number | null
          views: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          topic: string
          region?: string
          kind?: "search" | "video" | "news" | "social" | null
          url?: string | null
          searches?: number | null
          views?: number | null
          score?: number
          image_url?: string | null
          source?: string | null
          category?: string | null
          metadata?: Json | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          topic?: string
          score?: number
          image_url?: string | null
          source?: string | null
          category?: string | null
          metadata?: Json | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          id: string
          user_id: string
          stripe_subscription_id: string | null
          plan_id: string
          status: "active" | "past_due" | "cancelled" | "trialing"
          current_period_start: string
          current_period_end: string
          cancel_at_period_end: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          stripe_subscription_id?: string | null
          plan_id: string
          status?: "active" | "past_due" | "cancelled" | "trialing"
          current_period_start: string
          current_period_end: string
          cancel_at_period_end?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          stripe_subscription_id?: string | null
          plan_id?: string
          status?: "active" | "past_due" | "cancelled" | "trialing"
          current_period_start?: string
          current_period_end?: string
          cancel_at_period_end?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      projects: Tbl<ProjectRow, "user_id" | "topic">
      project_texts: Tbl<ProjectTextRow, "project_id" | "platform" | "max_chars">
      assets: Tbl<AssetRow, "project_id" | "user_id" | "kind" | "storage_path" | "mime_type">
      purchases: Tbl<PurchaseRow, "user_id" | "plan_id" | "stripe_session_id" | "amount_cents">
      credits: Tbl<CreditRow, "user_id">
      usage_events: Tbl<UsageRow, "action">
      newsletter_subscribers: Tbl<NewsletterRow, "email">
      audit_logs: Tbl<AuditLogRow, "action">
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      export_project: { Args: { p_project: string }; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
