// Unit tests for src/lib/listings/schema.ts. Run with `npm run test`.
// Pure validation only: no Supabase, no network, no env vars.
import { test } from 'node:test'
import assert from 'node:assert/strict'

import {
  createListingSchema,
  normalizeListingInput,
  toFieldErrors,
  updateListingSchema,
} from './schema.ts'

const validListing = {
  title: 'Maple Court Duplex',
  summary: 'Two units, both leased.',
  property_type: 'multi_family',
  address_line1: '12 Maple Ct',
  city: 'Provo',
  region: 'UT',
  postal_code: '84601',
}

test('createListingSchema fills the draft status and US country defaults', () => {
  const result = createListingSchema.safeParse(validListing)
  assert.equal(result.success, true)
  if (!result.success) return
  assert.equal(result.data.status, 'draft')
  assert.equal(result.data.country, 'US')
})

test('createListingSchema reports a missing title as a field error', () => {
  const result = createListingSchema.safeParse({ ...validListing, title: '   ' })
  assert.equal(result.success, false)
  if (result.success) return
  assert.deepEqual(toFieldErrors(result.error).title, ['Title is required'])
})

test('createListingSchema rejects more than two decimal places in the price', () => {
  const result = createListingSchema.safeParse({ ...validListing, asking_price: 10.555 })
  assert.equal(result.success, false)
})

test('updateListingSchema requires a valid UUID id', () => {
  const result = updateListingSchema.safeParse({ id: 'not-a-uuid' })
  assert.equal(result.success, false)
})

test('normalizeListingInput turns form strings into schema values', () => {
  assert.deepEqual(
    normalizeListingInput({ asking_price: '$1,000,000', address_line2: ' ', country: '' }),
    { asking_price: 1000000, address_line2: null },
  )
  assert.deepEqual(normalizeListingInput({ asking_price: '' }), { asking_price: null })
})
