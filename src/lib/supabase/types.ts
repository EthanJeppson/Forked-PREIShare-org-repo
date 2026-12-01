import type { ListingStatus, PropertyType } from '../../types'

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

// Mirrors supabase/migrations/20250321000000_sponsors_properties_rls.sql and
// docs/data-model/property-listings-schema.md. Change all three together.
type PropertyListingRow = {
  id: string
  owner_id: string
  title: string
  summary: string
  property_type: PropertyType
  status: ListingStatus
  address_line1: string
  address_line2: string | null
  city: string
  region: string
  postal_code: string
  country: string
  asking_price: number | null
  closed_at: string | null
  created_at: string
  updated_at: string
}

// created_at and updated_at are left out on purpose: the database sets them.
type PropertyListingInsert = {
  id?: string
  owner_id: string
  title: string
  summary: string
  property_type: PropertyType
  status?: ListingStatus
  address_line1: string
  address_line2?: string | null
  city: string
  region: string
  postal_code: string
  country?: string
  asking_price?: number | null
  closed_at?: string | null
}

// id, owner_id and created_at never change after insert, and a trigger rejects
// attempts to; updated_at is set by the trigger.
type PropertyListingUpdate = Partial<
  Omit<PropertyListingRow, 'id' | 'owner_id' | 'created_at' | 'updated_at'>
>

// Mirrors supabase/migrations/20250315000000_enable_pgvector_properties.sql, but
// only the columns the app reads. embedding and embedding_model are left out on
// purpose: rows and embeddings are written outside the app, and search reads them
// through match_properties. Signed-in users may only select (no insert/update).
type SampleListingRow = {
  id: string
  title: string
  description: string
  city: string | null
  asking_price: number | null
  created_at: string
}

// Mirrors supabase/migrations/20260415000000_saved_properties.sql and
// docs/saved-properties/data-model.md. Change all three together.
type SavedPropertyDbRow = {
  id: string
  user_id: string
  property_id: string
  created_at: string
}

// id and created_at have database defaults. user_id must be the session user
// (RLS WITH CHECK refuses anything else).
type SavedPropertyDbInsert = {
  id?: string
  user_id: string
  property_id: string
  created_at?: string
}

export type Database = {
  public: {
    Tables: {
      property_listings: {
        Row: PropertyListingRow
        Insert: PropertyListingInsert
        Update: PropertyListingUpdate
        Relationships: []
      }
      sample_listings: {
        Row: SampleListingRow
        Insert: { [_ in never]: never }
        Update: { [_ in never]: never }
        Relationships: []
      }
      saved_properties: {
        Row: SavedPropertyDbRow
        Insert: SavedPropertyDbInsert
        // The app never changes a saved row; it saves or removes it.
        Update: { [_ in never]: never }
        Relationships: [
          {
            // Postgres's default name for the property_id foreign key.
            foreignKeyName: 'saved_properties_property_id_fkey'
            columns: ['property_id']
            isOneToOne: false
            referencedRelation: 'sample_listings'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      // Mirrors supabase/migrations/20250315000001_match_properties_function.sql.
      // query_embedding is pgvector text, e.g. "[0.1,0.2,...]" (384 numbers).
      match_properties: {
        Args: { query_embedding: string; match_count?: number }
        Returns: Array<{
          id: string
          title: string
          description: string
          city: string | null
          asking_price: number | null
          similarity: number
        }>
      }
    }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}

export type PropertyListing = Database['public']['Tables']['property_listings']['Row']
export type PropertyListingNew =
  Database['public']['Tables']['property_listings']['Insert']
export type PropertyListingChanges =
  Database['public']['Tables']['property_listings']['Update']
