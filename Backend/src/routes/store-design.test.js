const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const jwt = require('jsonwebtoken');
const StoreController = require('../controllers/store.controller');
const StoreService = require('../services/store.service');

test('authenticated creation carries the builder design through the real store route', async t => {
    process.env.JWT_SECRET = 'isolated-store-design-test';
    const { storePayload } = await import('../../../Frontend/src/utils/storeDraft.js');
    let saved;
    const service = new StoreService({
        userModel: { findById: async id => ({ id }) },
        storeModel: {
            findBySlug: async () => null,
            create: async data => { saved = data; return { id: 'new-store', ...data }; }
        }
    });
    require.cache[require.resolve('../container')] = {
        exports: {
            aiService: {},
            storeController: new StoreController(service),
            mediaController: Object.fromEntries(['authorizeUploadStore', 'uploadImage', 'listByStore', 'delete', 'uploadMultiple']
                .map(key => [key, () => assert.fail('Unexpected media request')]))
        }
    };
    const app = express();
    app.use(express.json());
    app.use('/api', require('./index'));
    const server = app.listen(0, '127.0.0.1');
    t.after(() => server.close());
    await new Promise(resolve => server.once('listening', resolve));
    const body = JSON.stringify(storePayload({
        slug: 'test-ember',
        brand: { name: 'Ember', color: '#281511', accent: '#ce7030', direction: 'artisan', artwork: 'coffee', flow: 'story-first' },
        page: { title: 'Brew slowly', subtitle: 'Morning coffee', story: 'About us', collection: 'Our beans' }
    }, 'test@example.com'));
    const send = headers => fetch('http://127.0.0.1:' + server.address().port + '/api/stores', {
        method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body
    });
    assert.equal((await send()).status, 401);
    assert.equal(saved, undefined);
    const token = jwt.sign({ id: 'merchant' }, process.env.JWT_SECRET);
    const response = await send({ Authorization: 'Bearer ' + token });
    assert.equal(response.status, 201);
    assert.equal(saved.owner_id, 'merchant');
    assert.deepEqual(saved.settings, JSON.parse(body).settings);
    assert.deepEqual((await response.json()).data.settings, saved.settings);
});
