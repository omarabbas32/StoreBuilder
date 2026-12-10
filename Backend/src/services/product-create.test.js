const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const ProductService = require('./product.service');
const CreateProductRequestDTO = require('../dtos/product/CreateProductRequest.dto');
const { createProductSchema } = require('../validators/product.validator');

test('product creation skips category lookup when omitted and validates any supplied category', async (t) => {
    const storeId = randomUUID();
    const categoryId = randomUUID();
    const foreignCategoryId = randomUUID();
    const categoryLookup = t.mock.fn(async id => {
        assert.ok(id, 'Prisma category lookup requires an ID');
        if (id === categoryId) return { store_id: storeId };
        if (id === foreignCategoryId) return { store_id: 'other-store' };
        return null;
    });
    const create = t.mock.fn(async data => ({ id: 'product', ...data }));
    const service = new ProductService({
        productModel: { create },
        storeModel: { findById: async () => ({ owner_id: 'owner' }) },
        categoryModel: { findById: categoryLookup }
    });
    await assert.rejects(service.createProduct({ name: 'Sample product', price: 35 }, 'owner'), { statusCode: 400 });
    const createProduct = (fields = {}) => {
        const validated = createProductSchema.parse({ storeId, name: 'Sample product', price: 35, ...fields });
        return service.createProduct(CreateProductRequestDTO.fromRequest(validated), 'owner');
    };

    const uncategorized = await createProduct();
    assert.equal(uncategorized.categoryId, null);
    assert.equal(uncategorized.stock, 0);
    assert.equal(categoryLookup.mock.callCount(), 0);
    assert.equal((await createProduct({ categoryId })).categoryId, categoryId);
    await assert.rejects(createProduct({ categoryId: foreignCategoryId }), { statusCode: 400 });
    await assert.rejects(createProduct({ categoryId: randomUUID() }), { statusCode: 404 });
    assert.equal(create.mock.callCount(), 2);
});
