const test = require('node:test');
const assert = require('node:assert/strict');
const ProductService = require('./product.service');

test('product updates preserve, replace, and clear a category while rejecting cross-store assignments', async () => {
    const product = { id: 'product', store_id: 'store', category_id: 'original', price: 1, stock: 10 };
    let writes = 0;
    const service = new ProductService({
        productModel: {
            findById: async () => product,
            update: async (id, data) => {
                assert.equal(id, product.id);
                assert.equal(Object.hasOwn(data, 'categoryId'), false);
                assert.equal(Object.hasOwn(data, 'store_id'), false);
                writes++;
                for (const [key, value] of Object.entries(data)) {
                    if (value !== undefined) product[key] = value;
                }
                return product;
            }
        },
        storeModel: { findById: async () => ({ owner_id: 'owner' }) },
        categoryModel: {
            findById: async id => id === 'missing' ? null : { store_id: id === 'foreign' ? 'other' : 'store' }
        }
    });

    const edited = await service.updateProduct(product.id, {
        name: 'Edited', price: 12.5, description: 'New description', store_id: 'other'
    }, 'owner');
    assert.equal(edited.name, 'Edited');
    assert.equal(edited.price, 12.5);
    assert.equal(edited.description, 'New description');
    assert.equal(edited.categoryId, 'original');

    assert.equal((await service.updateProduct(product.id, { categoryId: 'local' }, 'owner')).categoryId, 'local');
    assert.equal((await service.updateProduct(product.id, { categoryId: null }, 'owner')).categoryId, null);
    await assert.rejects(service.updateProduct(product.id, { categoryId: 'foreign' }, 'owner'), { statusCode: 400 });
    await assert.rejects(service.updateProduct(product.id, { categoryId: 'missing' }, 'owner'), { statusCode: 404 });
    assert.equal(writes, 3);
});
