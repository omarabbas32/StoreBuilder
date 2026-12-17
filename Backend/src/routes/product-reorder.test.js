const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const jwt = require('jsonwebtoken');
const ProductController = require('../controllers/product.controller');

process.env.JWT_SECRET = 'reorder-route-test-secret';
const calls = [];
require.cache[require.resolve('../container')] = {
    exports: {
        productController: new ProductController({ reorderProducts: async (dto, userId) => calls.push({ dto, userId }) }),
        // The shared router also mounts these handlers during initialization.
        mediaController: Object.fromEntries(
            ['authorizeUploadStore', 'uploadImage', 'listByStore', 'delete', 'uploadMultiple']
                .map(name => [name, () => assert.fail('Unexpected media request')])
        )
    }
};
const router = require('./index');
const ids = ['00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002'];

test('mounted product reorder endpoint authenticates, validates, and dispatches', async (t) => {
    const app = express();
    app.use(express.json());
    app.use('/api', router);
    const server = app.listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
    t.after(() => server.close());
    const url = `http://127.0.0.1:${server.address().port}/api/products/reorder`;
    const token = jwt.sign({ id: 'owner-1' }, process.env.JWT_SECRET);
    const post = (body, authenticated = true) => fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(authenticated ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(body)
    });

    assert.equal((await post({ productIds: ids }, false)).status, 401);
    for (const productIds of [[], ['invalid-id'], [ids[0], ids[0]]]) {
        assert.equal((await post({ productIds })).status, 400);
    }
    assert.equal(calls.length, 0);
    const response = await post({ productIds: [...ids].reverse() });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).success, true);
    assert.deepEqual(calls, [{ dto: { productIds: [...ids].reverse() }, userId: 'owner-1' }]);
});
