import { createServerFn } from '@tanstack/react-start'
import { getSession } from '../lib/auth/session.ts'
import type { ServerSession } from '../lib/auth/session.ts'
import { createServerSupabaseClient } from '../lib/supabase.server.ts'
import type { SavedProperty } from '../types'

// Server functions for the signed-in investor's private shortlist
// (public.saved_properties, supabase/migrations/20260415000000_saved_properties.sql).
//
// The browser may send a property id. It never chooses the user: every function
// reads the session itself (httpOnly cookie, checked with Supabase auth.getUser)
// and writes or filters by that session user's id only. The Supabase client acts
// as the signed-in user, so Row Level Security still applies; the user_id
// filters and savedRowBelongsToUser below are a second line, not the only one.
// No service-role key, no new client, no SQL. Failures come back as
// `{ ok: false, code, error }` with a message that is safe to show.

export type SavedPropertyErrorCode =
  | 'unauthenticated'
  | 'unavailable'
  | 'validation'
  | 'not_found'
  | 'database'

type Failure = { ok: false; code: SavedPropertyErrorCode; error: string }

export type ListSavedResult = { ok: true; items: SavedProperty[] } | Failure
export type SavePropertyResult = { ok: true; saved: SavedProperty } | Failure
export type RemoveSavedResult = { ok: true; removed: boolean } | Failure

/** What the browser may send: the listing to save or remove. Nothing else. */
export type SavedPropertyInput = { propertyId: string }

/**
 * True only when both ids are the same non-empty string. Missing, null or
 * empty ids are never a match. A plain function (not a server function) so a
 * test can call it without a database.
 */
export function savedRowBelongsToUser(
  rowUserId: string | null | undefined,
  sessionUserId: string | null | undefined,
): boolean {
  if (typeof rowUserId !== 'string' || rowUserId.length === 0) return false
  if (typeof sessionUserId !== 'string' || sessionUserId.length === 0) return false
  return rowUserId === sessionUserId
}

// DATABASE columns of saved_properties, plus the SCREEN fields of the existing
// sample_listings row that property_id points at, nested as `listing`.
const SAVED_COLUMNS =
  'id, user_id, property_id, created_at, listing:sample_listings(title, description, city)'

type SavedRowWithListing = {
  id: string
  user_id: string
  property_id: string
  created_at: string
  listing: SavedProperty['listing'] | null
}

/** Null when the joined listing is missing (it should not be: the foreign key cascades). */
function toSavedProperty(row: SavedRowWithListing): SavedProperty | null {
  if (!row.listing) return null
  return {
    id: row.id,
    user_id: row.user_id,
    property_id: row.property_id,
    created_at: row.created_at,
    listing: {
      title: row.listing.title,
      description: row.listing.description,
      city: row.listing.city,
    },
  }
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** The property id from the browser, or a refusal. A user id on the input is refused, never used. */
function readPropertyId(
  input: SavedPropertyInput | undefined,
): { ok: true; propertyId: string } | Failure {
  if (
    typeof input === 'object' &&
    input !== null &&
    ('userId' in input || 'user_id' in input)
  ) {
    return {
      ok: false,
      code: 'validation',
      error: 'Do not send a user id. The server uses your sign-in.',
    }
  }
  const propertyId =
    typeof input?.propertyId === 'string' ? input.propertyId.trim() : ''
  if (!propertyId) {
    return { ok: false, code: 'validation', error: 'A property id is required.' }
  }
  if (!UUID_PATTERN.test(propertyId)) {
    return { ok: false, code: 'validation', error: 'That property id is not valid.' }
  }
  return { ok: true, propertyId }
}

type SessionResult = { ok: true; session: ServerSession } | Failure

async function requireSession(): Promise<SessionResult> {
  try {
    const session = await getSession()
    if (session) return { ok: true, session }
    return { ok: false, code: 'unauthenticated', error: 'Sign in required.' }
  } catch (error) {
    console.error('[saved-properties] could not read the session', error)
    return {
      ok: false,
      code: 'unavailable',
      error: 'Saved properties are temporarily unavailable. Try again.',
    }
  }
}

function databaseFailure(
  action: string,
  error: { code?: string; message: string },
): Failure {
  console.error(`[saved-properties] ${action} failed`, error.code, error.message)
  return { ok: false, code: 'database', error: `Could not ${action}. Try again.` }
}

// Postgres error codes returned by PostgREST.
const UNIQUE_VIOLATION = '23505'
const FOREIGN_KEY_VIOLATION = '23503'

/** Loader: the session user's saved properties, newest first. An empty list is a success. */
export const listSavedProperties = createServerFn({ method: 'GET' }).handler(
  async (): Promise<ListSavedResult> => {
    const auth = await requireSession()
    if (!auth.ok) return auth
    const { accessToken, user } = auth.session

    const { data, error } = await createServerSupabaseClient(accessToken)
      .from('saved_properties')
      .select(SAVED_COLUMNS)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) return databaseFailure('load your saved properties', error)

    const items: SavedProperty[] = []
    for (const row of data ?? []) {
      if (!savedRowBelongsToUser(row.user_id, user.id)) continue
      const saved = toSavedProperty(row)
      if (saved) items.push(saved)
    }
    return { ok: true, items }
  },
)

/**
 * Action: save one listing to the session user's shortlist. Idempotent: saving
 * a listing that is already saved returns the existing row as success, and
 * never creates a second row (the table's unique (user_id, property_id) backs this up).
 */
export const saveProperty = createServerFn({ method: 'POST' })
  .validator((input: SavedPropertyInput) => input)
  .handler(async ({ data }): Promise<SavePropertyResult> => {
    const property = readPropertyId(data)
    if (!property.ok) return property

    const auth = await requireSession()
    if (!auth.ok) return auth
    const { accessToken, user } = auth.session
    const supabase = createServerSupabaseClient(accessToken)

    const readExisting = () =>
      supabase
        .from('saved_properties')
        .select(SAVED_COLUMNS)
        .eq('user_id', user.id)
        .eq('property_id', property.propertyId)
        .maybeSingle()

    // Already saved by this user: return that row, insert nothing.
    const existing = await readExisting()
    if (existing.error) return databaseFailure('check your shortlist', existing.error)
    if (existing.data && savedRowBelongsToUser(existing.data.user_id, user.id)) {
      const saved = toSavedProperty(existing.data)
      if (saved) return { ok: true, saved }
    }

    // user_id comes from the session, never from the browser.
    const { data: inserted, error: insertError } = await supabase
      .from('saved_properties')
      .insert({ user_id: user.id, property_id: property.propertyId })
      .select(SAVED_COLUMNS)
      .single()

    if (insertError) {
      // A second click raced the first and hit the unique pair: read the row back as success.
      if (insertError.code === UNIQUE_VIOLATION) {
        const again = await readExisting()
        if (again.data && savedRowBelongsToUser(again.data.user_id, user.id)) {
          const saved = toSavedProperty(again.data)
          if (saved) return { ok: true, saved }
        }
      }
      if (insertError.code === FOREIGN_KEY_VIOLATION) {
        return { ok: false, code: 'not_found', error: 'That property does not exist.' }
      }
      return databaseFailure('save this property', insertError)
    }

    if (!inserted || !savedRowBelongsToUser(inserted.user_id, user.id)) {
      return databaseFailure('save this property', { message: 'insert returned no own row' })
    }
    const saved = toSavedProperty(inserted)
    if (!saved) {
      return databaseFailure('save this property', { message: 'saved row has no listing' })
    }
    return { ok: true, saved }
  })

/**
 * Action: remove one listing from the session user's shortlist. Removing a
 * listing that is not saved is a success with `removed: false`.
 */
export const removeSavedProperty = createServerFn({ method: 'POST' })
  .validator((input: SavedPropertyInput) => input)
  .handler(async ({ data }): Promise<RemoveSavedResult> => {
    const property = readPropertyId(data)
    if (!property.ok) return property

    const auth = await requireSession()
    if (!auth.ok) return auth
    const { accessToken, user } = auth.session
    const supabase = createServerSupabaseClient(accessToken)

    const { data: existing, error: readError } = await supabase
      .from('saved_properties')
      .select('id, user_id')
      .eq('user_id', user.id)
      .eq('property_id', property.propertyId)
      .maybeSingle()

    if (readError) return databaseFailure('check your shortlist', readError)
    if (!existing) return { ok: true, removed: false }

    // Ownership check before any delete: a property id alone is not proof.
    if (!savedRowBelongsToUser(existing.user_id, user.id)) {
      return {
        ok: false,
        code: 'not_found',
        error: 'You can only remove your own saved property.',
      }
    }

    const { error: deleteError } = await supabase
      .from('saved_properties')
      .delete()
      .eq('id', existing.id)
      .eq('user_id', user.id)

    if (deleteError) return databaseFailure('remove this property', deleteError)
    return { ok: true, removed: true }
  })
