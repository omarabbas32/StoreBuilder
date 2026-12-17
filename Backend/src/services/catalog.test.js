const test = require('node:test');
const assert = require('node:assert/strict');
const { createStoreSchema } = require('../validators/store.validator');
const StoreService = require('./store.service');

const item = { name: 'Coffee', category: 'Beans', description: 'Single origin', price: 135.99, stock: 6 };
const draft = { name: 'Ember', slug: 'ember', catalog: [item] };

test('validate reviewed inventory before starting a write', () => {
    assert.ok(createStoreSchema.safeParse(draft).success);
    for (const change of [{ price: 0 }, { price: 1.234 }, { stock: -1 }, { category: ' ' },
        { image: 'javascript:alert(1)' }, { store_id: 'foreign' }, { category_id: 'foreign' }]) {
        assert.equal(createStoreSchema.safeParse({ ...draft, catalog: [{ ...item, ...change }] }).success, false);
    }
});

test('store, categories and ordered inventory share one transaction and derive store ID server-side', async () => {
    const categories = [];
    let products;
    const tx = {
        store: { create: async ({ data }) => ({ ...data, id: 'created' }) },
        category: { create: async ({ data }) => ({ id: categories.push(data) }) },
        product: { createMany: async ({ data }) => { products = data; } }
    };
    const service = new StoreService({
        storeModel: { findBySlug: async () => null },
        userModel: { findById: async id => ({ id }) },
        prisma: { $transaction: fn => fn(tx) }
    });
    const store = await service.createStore({ ...draft, catalog: [item, { ...item, category: 'beans' }] }, 'owner');
    assert.equal(store.owner_id, 'owner');
    assert.deepEqual(categories.map(c => c.name), ['All Products', 'Beans']);
    assert.ok(products.every(p => p.store_id === store.id && p.category_id === 2));
    assert.deepEqual(products.map(p => p.sort_order), [0, 1]);
});
