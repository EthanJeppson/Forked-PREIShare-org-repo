// Unit tests for savedRowBelongsToUser in src/server/saved-properties.ts.
// Run with `npm run test`. Pure function only: no Supabase, no network, no env vars, no keys.
// It imports the real helper; Row Level Security on saved_properties is still the database lock,
// and this helper must agree with it (a row belongs only to the same signed-in user id).
import { test } from 'node:test'
import assert from 'node:assert/strict'

import { savedRowBelongsToUser } from './saved-properties.ts'

// Made-up ids in the uuid shape Supabase uses. Not real accounts.
const INVESTOR_A = '11111111-1111-4111-8111-111111111111'
const INVESTOR_B = '22222222-2222-4222-8222-222222222222'

test('the same signed-in investor owns the saved row', () => {
  assert.equal(savedRowBelongsToUser(INVESTOR_A, INVESTOR_A), true)
})

test('a different investor does not own the saved row', () => {
  assert.equal(savedRowBelongsToUser(INVESTOR_A, INVESTOR_B), false)
  assert.equal(savedRowBelongsToUser(INVESTOR_B, INVESTOR_A), false)
})

test('a missing signed-in id never owns the row', () => {
  assert.equal(savedRowBelongsToUser(INVESTOR_A, null), false)
  assert.equal(savedRowBelongsToUser(INVESTOR_A, undefined), false)
  assert.equal(savedRowBelongsToUser(INVESTOR_A, ''), false)
})

test('a missing row user id is never a match', () => {
  assert.equal(savedRowBelongsToUser(null, INVESTOR_A), false)
  assert.equal(savedRowBelongsToUser(undefined, INVESTOR_A), false)
  assert.equal(savedRowBelongsToUser('', INVESTOR_A), false)
})

test('two missing ids are not a match', () => {
  assert.equal(savedRowBelongsToUser(null, null), false)
  assert.equal(savedRowBelongsToUser(undefined, undefined), false)
  assert.equal(savedRowBelongsToUser('', ''), false)
})

test('ids must match exactly (no trimming or case folding)', () => {
  const lettered = 'abcdefab-cdef-4abc-8def-abcdefabcdef'
  assert.equal(savedRowBelongsToUser(INVESTOR_A, ` ${INVESTOR_A}`), false)
  assert.equal(savedRowBelongsToUser(lettered.toUpperCase(), lettered), false)
})
