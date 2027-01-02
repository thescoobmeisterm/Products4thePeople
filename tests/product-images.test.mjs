import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveProductImageUrls } from '../src/lib/productImages.ts';
const normalize = (s) => s.trim().replace(/^http:\/\/localhost:4000(?=\/uploads\/)/, '');
const placeholder = './product-photo-pending.svg';
test('missing or blank product photos use only the honest placeholder', () => {
  assert.deepEqual(resolveProductImageUrls(undefined, [], normalize, placeholder), [placeholder]);
  assert.deepEqual(resolveProductImageUrls([' ', ''], ['  '], normalize, placeholder), [placeholder]);
});
test('explicit gallery order is authoritative; legacy media is not appended', () => {
  assert.deepEqual(resolveProductImageUrls([' /uploads/front.jpg ', '/uploads/blue.jpg', '/uploads/red.jpg'], ['/uploads/packaging.jpg'], normalize, placeholder), ['/uploads/front.jpg', '/uploads/blue.jpg', '/uploads/red.jpg']);
});
test('listing-only primary photos are shown consistently, without duplicates', () => {
  assert.deepEqual(resolveProductImageUrls(undefined, ['http://localhost:4000/uploads/p.jpg', '/uploads/p.jpg', '/uploads/p2.jpg'], normalize, placeholder), ['/uploads/p.jpg', '/uploads/p2.jpg']);
});
test('explicit galleries exclude separate stale media, even if marked listing', () => {
  assert.deepEqual(resolveProductImageUrls(['/uploads/p2.jpg', '/uploads/p.jpg'], ['/uploads/p.jpg', '/uploads/p3.jpg'], normalize, placeholder), ['/uploads/p2.jpg', '/uploads/p.jpg']);
});
import { isCatalogIllustration } from '../src/lib/catalogIllustrations.ts';
test('legacy concept paths are labeled without a repository SKU mapping', () => {
  assert.equal(isCatalogIllustration('./catalog-illustrations/example.webp'), true);
  assert.equal(isCatalogIllustration('./draft-concepts/example.webp'), true);
  assert.equal(isCatalogIllustration('/uploads/actual.webp'), false);
});
test('actual attached photos win over pending image', () => {
  assert.deepEqual(resolveProductImageUrls(['/uploads/actual.jpg'], [], normalize, placeholder), ['/uploads/actual.jpg']);
  assert.deepEqual(resolveProductImageUrls(undefined, ['/uploads/listing.jpg'], normalize, placeholder), ['/uploads/listing.jpg']);
  assert.deepEqual(resolveProductImageUrls(undefined, [], normalize, placeholder), [placeholder]);
});
