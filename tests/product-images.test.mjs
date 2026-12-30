import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveProductImageUrls } from '../src/lib/productImages.ts';
const normalize = (s) => s.trim().replace(/^http:\/\/localhost:4000(?=\/uploads\/)/, '');
const placeholder = './product-photo-pending.svg';
test('missing or blank product photos use only the honest placeholder', () => {
  assert.deepEqual(resolveProductImageUrls(undefined, [], normalize, placeholder), [placeholder]);
  assert.deepEqual(resolveProductImageUrls([' ', ''], ['  '], normalize, placeholder), [placeholder]);
});
test('explicit uploaded images maintain their exact variation order', () => {
  assert.deepEqual(resolveProductImageUrls([' /uploads/front.jpg ', '/uploads/blue.jpg', '/uploads/red.jpg'], ['/uploads/packaging.jpg'], normalize, placeholder), ['/uploads/front.jpg', '/uploads/blue.jpg', '/uploads/red.jpg', '/uploads/packaging.jpg']);
});
test('listing-only primary photos are shown consistently, without duplicates', () => {
  assert.deepEqual(resolveProductImageUrls(undefined, ['http://localhost:4000/uploads/p.jpg', '/uploads/p.jpg', '/uploads/p2.jpg'], normalize, placeholder), ['/uploads/p.jpg', '/uploads/p2.jpg']);
});
test('explicit photo followed by duplicate media preserves product order', () => {
  assert.deepEqual(resolveProductImageUrls(['/uploads/p2.jpg', '/uploads/p.jpg'], ['/uploads/p.jpg', '/uploads/p3.jpg'], normalize, placeholder), ['/uploads/p2.jpg', '/uploads/p.jpg', '/uploads/p3.jpg']);
});
import { catalogIllustrationIds, getCatalogIllustration, isCatalogIllustration } from '../src/lib/catalogIllustrations.ts';
import { existsSync } from 'node:fs';
test('38 unique catalog illustrations exist on disk and always carry the illustration marker', () => {
  assert.equal(catalogIllustrationIds.size, 38);
  for (const id of catalogIllustrationIds) {
    const url = getCatalogIllustration(id, id, './');
    assert.equal(url, `./catalog-illustrations/${id}.webp`);
    assert.ok(isCatalogIllustration(url));
    assert.ok(existsSync(`public/catalog-illustrations/${id}.webp`));
  }
  assert.equal(getCatalogIllustration('unknown', 'unknown', './'), undefined);
  assert.equal(getCatalogIllustration('ceramic-wax-spray', 'unrelated-name', './'), undefined);
  assert.equal(isCatalogIllustration('/uploads/photo.webp'), false);
});
test('actual supplier photos win over the generated fallback', () => {
  const illustration = getCatalogIllustration('dog-water-bottle', 'dog-water-bottle', './');
  assert.deepEqual(resolveProductImageUrls(['/uploads/actual.jpg'], [], normalize, illustration), ['/uploads/actual.jpg']);
  assert.deepEqual(resolveProductImageUrls(undefined, ['/uploads/listing.jpg'], normalize, illustration), ['/uploads/listing.jpg']);
  assert.deepEqual(resolveProductImageUrls(undefined, [], normalize, illustration), [illustration]);
});
