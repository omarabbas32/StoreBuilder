import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server.js';

const root = fileURLToPath(new URL('../', import.meta.url));
let vite;
test.before(async () => { vite = await createServer({ root, server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } }); });
test.after(async () => { await vite?.close(); });

test('API responses retain pagination and unsuccessful result flags', async () => {
    const { default: api } = await vite.ssrLoadModule('/src/services/api.js');
    const body = { success: true, data: [{ id: 'product-1' }], pagination: { currentPage: 2, pages: 3 } };
    api.defaults.adapter = async config => ({ data: body, status: 200, statusText: 'OK', headers: {}, config });
    const result = await api.get('/test');
    assert.deepEqual(result.data, body.data);
    assert.deepEqual(result.pagination, body.pagination);
    body.success = false;
    body.message = 'Could not save products';
    const failure = await api.get('/test');
    assert.equal(failure.success, false);
    assert.equal(failure.error, body.message);
});

test('custom product button classes preserve base styles and saving state', async () => {
    const { default: Button } = await vite.ssrLoadModule('/src/components/ui/Button.jsx');
    const markup = renderToStaticMarkup(React.createElement(Button, { className: 'save-order-btn', loading: true }, 'Save order'));
    assert.match(markup, /class="btn btn-primary btn-md btn-loading save-order-btn"/);
    assert.match(markup, /disabled=""/);
    assert.match(markup, /btn-spinner/);
});

test('landing renders signup, demo, mobile navigation, palette controls, and local artwork', async () => {
    const { default: LandingPage } = await vite.ssrLoadModule('/src/pages/LandingPage.jsx');
    const markup = renderToStaticMarkup(React.createElement(StaticRouter, { location: '/' }, React.createElement(LandingPage)));
    assert.match(markup, /href="\/register"/);
    assert.match(markup, /href="\/demo"/);
    assert.match(markup, /aria-controls="landing-navigation"/);
    assert.match(markup, /aria-expanded="false"/);
    assert.equal((markup.match(/aria-label="Preview .*? palette"/g) || []).length, 3);
    assert.equal((markup.match(/<h1\b/g) || []).length, 1);
    for (const match of markup.matchAll(/src="(\/assets\/[^\"]+)"/g)) {
        assert.equal(existsSync(fileURLToPath(new URL(`../public${match[1]}`, import.meta.url))), true);
    }
});
