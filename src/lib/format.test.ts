// Unit tests for src/lib/format.ts. Run with `npm run test` (Node's built-in
// test runner; Node strips the TypeScript types, so no extra tools are needed).
import { test } from 'node:test'
import assert from 'node:assert/strict'

import {
  formatCurrency,
  formatListingStatus,
  formatPropertyType,
} from './format.ts'

test('formatCurrency shows whole US dollars with commas', () => {
  assert.equal(formatCurrency(50000), '$50,000')
  assert.equal(formatCurrency(1250000.4), '$1,250,000')
})

test('formatPropertyType gives investor-friendly labels', () => {
  assert.equal(formatPropertyType('single_family'), 'Single-family')
  assert.equal(formatPropertyType('land'), 'Land')
})

test('formatListingStatus gives investor-friendly labels', () => {
  assert.equal(formatListingStatus('under_contract'), 'Under contract')
  assert.equal(formatListingStatus('draft'), 'Draft')
})
