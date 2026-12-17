import { test } from 'node:test';
import assert from 'node:assert/strict';
import { network } from '../src/network.mjs';
import { pageFor } from '../src/pages.mjs';

test('one home is one visitor, whatever address it uses', () => {
  assert.equal(network('203.0.113.7'), '203.0.113.7');
  assert.equal(network('2001:db8:1:2:aaaa::1'), network('2001:0db8:0001:0002:ffff:1:2:3'));
  assert.notEqual(network('2001:db8:1:2::1'), network('2001:db8:1:3::1'));
  assert.equal(network('2001:db8::1'), '2001:db8:0:0');
});

test('addresses with an id are served by one page file', () => {
  const id = '11111111-1111-4111-8111-111111111111';
  assert.equal(pageFor(`/shop/products/${id}`), '/shop/products/_');
  assert.equal(pageFor(`/shop/products/${id}/`), '/shop/products/_');
  assert.equal(pageFor(`/shop/products/${id}.txt`), '/shop/products/_.txt');
  assert.equal(pageFor('/shop/herders/batbayar'), '/shop/herders/_');
  for (const other of ['/shop/products/../../x', '/shop/products/abc', '/herder/orders', '/shop/herders/a/b']) assert.equal(pageFor(other), null);
});
