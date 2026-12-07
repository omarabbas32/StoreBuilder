import test from 'node:test';
import assert from 'node:assert/strict';
import { getSubdomain } from './subdomain.js';

test('DuckDNS root opens the platform; store subdomains remain available', () => {
    assert.equal(getSubdomain('storelyy.duckdns.org'), null);
    assert.equal(getSubdomain('shop.storelyy.duckdns.org'), 'shop');
    assert.equal(getSubdomain('api.storelyy.duckdns.org'), null);
});

test('configured application domain supports URLs and multi-label public suffixes', () => {
    assert.equal(getSubdomain('storelyy.duckdns.org', 'https://storelyy.duckdns.org'), null);
    assert.equal(getSubdomain('shop.storelyy.duckdns.org', 'https://storelyy.duckdns.org'), 'shop');
    assert.equal(getSubdomain('storely.co.uk', 'storely.co.uk'), null);
    assert.equal(getSubdomain('shop.storely.co.uk', 'storely.co.uk'), 'shop');
    assert.equal(getSubdomain('unrelated.example.com', 'storelyy.duckdns.org'), null);
    assert.equal(getSubdomain('badstorelyy.duckdns.org', 'storelyy.duckdns.org'), null);
    assert.equal(getSubdomain('a.b.storelyy.duckdns.org', 'storelyy.duckdns.org'), null);
});

test('reserved names, localhost, IPv4, and IPv6 are handled consistently', () => {
    for (const name of ['www', 'api', 'admin', 'app']) {
        assert.equal(getSubdomain(`${name}.storelyy.duckdns.org`), null);
    }
    assert.equal(getSubdomain('localhost'), null);
    assert.equal(getSubdomain('shop.localhost'), 'shop');
    assert.equal(getSubdomain('127.0.0.1'), null);
    assert.equal(getSubdomain('[::1]'), null);
    assert.equal(getSubdomain('storely.com'), null);
    assert.equal(getSubdomain('shop.storely.com'), 'shop');
    assert.equal(getSubdomain('SHOP.STORELYY.DUCKDNS.ORG.'), 'shop');
});
