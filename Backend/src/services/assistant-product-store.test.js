const test = require('node:test');
const assert = require('node:assert/strict');
const OnboardingController = require('../controllers/onboarding.controller');
const OnboardingService = require('./onboarding.service');

function fixture(payload, stores = [{ id: 'first' }, { id: 'selected' }]) {
    const aiCalls = [];
    const service = new OnboardingService({
        storeService: { getStoresByOwner: async () => stores },
        productService: { getProductsByStore: async () => ({ products: [] }) },
        categoryService: { getCategoriesByStore: async () => [] },
        componentService: { getActiveComponents: async () => [] },
        aiService: { assistantChat: async (messages, context) => {
            aiCalls.push(context);
            return { success: true, data: structuredClone(payload) };
        } }
    });
    const controller = new OnboardingController(service);
    return {
        aiCalls,
        request(storeId) {
            return new Promise((resolve, reject) => controller.assistantChat(
                { user: { id: 'owner' }, body: { messages: [], storeId } },
                { status: () => ({ json: response => resolve(response.data) }) },
                reject
            ));
        }
    };
}

const createProduct = fields => ({
    type: 'CREATE_PRODUCT',
    method: 'POST',
    url: '/products',
    data: { name: 'Example product', price: 20, ...fields }
});

test('the selected owned store supplies the product store ID for multi-store merchants', async () => {
    const { request, aiCalls } = fixture({ actions: [createProduct()] });
    const result = await request('selected');
    assert.equal(aiCalls[0].activeStoreId, 'selected');
    assert.deepEqual(result.data.actions[0].data, { name: 'Example product', price: 20, storeId: 'selected' });
    await assert.rejects(request('unowned'), { statusCode: 404 });
    assert.equal(aiCalls.length, 1);
});

test('product creation accepts a legacy store ID or a sole store and rejects ambiguous or conflicting targets', async () => {
    const missing = fixture({ action: createProduct() });
    assert.match((await missing.request()).error, /Select a store/);

    const sole = fixture({ action: createProduct() }, [{ id: 'first' }]);
    assert.equal((await sole.request()).data.action.data.storeId, 'first');

    const legacy = fixture({ action: createProduct({ store_id: 'first' }) });
    const result = await legacy.request();
    assert.equal(result.data.action.data.storeId, 'first');
    assert.equal(Object.hasOwn(result.data.action.data, 'store_id'), false);
    assert.equal((await legacy.request('selected')).success, false);
    assert.equal((await fixture({ actions: [createProduct({ storeId: 'unowned' })] }).request()).success, false);
});
