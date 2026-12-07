const test = require('node:test');
const assert = require('node:assert/strict');
const ProductService = require('./product.service');

function fixture({ failOnUpdate = false } = {}) {
    let products = ['a', 'b', 'c', 'd'].map((id, sort_order) => ({ id, store_id: 'store-1', sort_order }));
    let transactions = 0;
    const service = new ProductService({
        productModel: { findById: async id => products.find(product => product.id === id) || null },
        storeModel: { findById: async () => ({ id: 'store-1', owner_id: 'owner-1' }) },
        prisma: { $transaction: async callback => {
            transactions++;
            const snapshot = structuredClone(products);
            try {
                return await callback({ product: {
                    findMany: async () => [...products].sort((a, b) => a.sort_order - b.sort_order),
                    update: async ({ where, data }) => {
                        if (failOnUpdate && where.id === 'c') throw new Error('Database write failed');
                        Object.assign(products.find(product => product.id === where.id), data);
                    }
                } });
            } catch (error) {
                products = snapshot;
                throw error;
            }
        } }
    });
    return { service, get products() { return products; }, get transactions() { return transactions; } };
}

test('reordering a later page keeps preceding products in place', async () => {
    const context = fixture();
    await context.service.reorderProducts({ productIds: ['d', 'c'] }, 'owner-1');
    assert.deepEqual([...context.products].sort((a, b) => a.sort_order - b.sort_order).map(p => p.id), ['a', 'b', 'd', 'c']);
});

test('unknown products and a different owner cannot change ordering', async () => {
    for (const [productIds, owner, status] of [[['missing'], 'owner-1', 404], [['a', 'b'], 'other-owner', 403]]) {
        const context = fixture();
        await assert.rejects(context.service.reorderProducts({ productIds }, owner), error => error.statusCode === status);
        assert.equal(context.transactions, 0);
    }
});

test('failed writes propagate and the transaction preserves the original order', async () => {
    const context = fixture({ failOnUpdate: true });
    await assert.rejects(context.service.reorderProducts({ productIds: ['d', 'c'] }, 'owner-1'), /Database write failed/);
    assert.deepEqual(context.products.map(product => product.sort_order), [0, 1, 2, 3]);
});
