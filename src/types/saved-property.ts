/**
 * One saved property on a signed-in investor's private shortlist.
 *
 * Matches:
 * - supabase/migrations/20260415000000_saved_properties.sql (the table)
 * - docs/saved-properties/data-model.md (the column and policy contract)
 *
 * DATABASE fields are the columns stored on public.saved_properties.
 * SCREEN fields live under `listing`. They come from the existing
 * public.sample_listings row that property_id points at, so a later /saved
 * page can show a card. They are not saved_properties columns.
 *
 * No embedding here: the one embedding already lives on sample_listings, and
 * property_id is the link to it.
 *
 * UUIDs and timestamps arrive from Supabase as strings.
 * The migration has no updated_at column, so this type has none either.
 */

/** DATABASE. The four columns stored on saved_properties. Not the whole listing. */
export type SavedPropertyRow = {
  /** DATABASE. Primary key of this shortlist row (uuid). */
  id: string;
  /** DATABASE. The signed-in investor who saved it. RLS compares this to auth.uid(). */
  user_id: string;
  /** DATABASE. Foreign key to the existing sample_listings row (uuid). Not a copy of the listing. */
  property_id: string;
  /** DATABASE. When this investor saved the property (timestamptz as text). */
  created_at: string;
};

/**
 * SCREEN only. Display fields read from the existing sample_listings row,
 * using that table's own column names. Not stored on saved_properties.
 */
export type SavedPropertyListing = {
  /** SCREEN. sample_listings.title (not null). */
  title: string;
  /** SCREEN. sample_listings.description (not null). */
  description: string;
  /** SCREEN. sample_listings.city, the listing's location; may be null. */
  city: string | null;
};

/**
 * What a later /saved page needs for one saved property:
 * the stored shortlist row (DATABASE) plus the listing details (SCREEN).
 */
export type SavedProperty = SavedPropertyRow & {
  /** SCREEN. Listing details joined in for display. */
  listing: SavedPropertyListing;
};
