/**
 * Contract for turning sample-listing text into an embedding.
 * Source of truth: docs/embedding-data-model.md (it wins on any difference).
 * No network code lives here; see ./generate.ts for the implementation.
 */

/**
 * Length of every embedding: the size gte-small returns.
 * Must equal the `extensions.vector(384)` column in
 * supabase/migrations/20250315000000_enable_pgvector_properties.sql.
 * Never change it alone: the model, the data model doc and the migration change together.
 */
export const EMBEDDING_DIMENSIONS = 384

/**
 * The one model PREIshare embeds with, for listings and buyer queries alike.
 * Stored in `sample_listings.embedding_model` next to every vector.
 */
export const EMBEDDING_MODEL = 'gte-small'

/**
 * The listing text that gets embedded: exactly `title` and `description`.
 * `city`, `asking_price` and ids are never embedded (data model, "What text is embedded").
 * Both must contain more than spaces, matching the table's check constraints.
 */
export type PropertyEmbeddingInput = {
  title: string
  description: string
}

/** Why an embedding could not be produced. */
export type EmbeddingErrorCode =
  /** Title or description is empty or only spaces. The provider is never called. */
  | 'EMPTY_INPUT'
  /** `SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY` is not set, so the embed function can't be reached. */
  | 'MISSING_API_KEY'
  /** The embed function failed, timed out, or returned something that isn't a list of numbers. */
  | 'PROVIDER_ERROR'
  /** A list came back, but not exactly EMBEDDING_DIMENSIONS finite numbers. */
  | 'DIMENSION_MISMATCH'

export type EmbeddingSuccess = {
  ok: true
  /** Exactly EMBEDDING_DIMENSIONS numbers that stand for the text's meaning. */
  embedding: Array<number>
  model: typeof EMBEDDING_MODEL
  dimensions: typeof EMBEDDING_DIMENSIONS
}

export type EmbeddingFailure = {
  ok: false
  code: EmbeddingErrorCode
  /** Plain-language explanation for logs and seed output. Never contains a key. */
  message: string
}

/** Check `ok` first: `true` means a usable vector, `false` means read `code`. */
export type EmbeddingResult = EmbeddingSuccess | EmbeddingFailure
