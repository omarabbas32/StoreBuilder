const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const MediaController = require('./media.controller');

test('image library authorizes store access and scopes writes to the authorized store', async () => {
    const storeId = randomUUID();
    const uploadId = randomUUID();
    const image = { url: 'https://example.test/photo.png', publicId: 'photo', originalName: 'photo.png', size: 20, format: 'image/png' };
    let saved;
    let deleted;
    const controller = new MediaController({ uploadMultiple: async () => [image] }, {
        store: {
            findFirst: async ({ where }) => where.id === storeId && where.owner_id === 'owner' ? { id: storeId } : null
        },
        upload: {
            createMany: async ({ data }) => { saved = data; },
            deleteMany: async ({ where }) => { deleted = where; return { count: 0 }; }
        }
    });
    const authorize = req => new Promise((resolve, reject) =>
        controller.authorizeUploadStore(req, {}, error => error ? reject(error) : resolve()));
    const respond = (handler, req) => new Promise((resolve, reject) => {
        const res = {
            status(code) { this.code = code; return this; },
            json(body) { resolve({ status: this.code, body }); }
        };
        handler(req, res, reject);
    });
    const req = { params: { storeId, id: uploadId }, query: {}, user: { id: 'owner' } };
    await assert.rejects(authorize({ ...req, user: { id: 'other' } }), { statusCode: 404 });
    await authorize(req);
    const response = await respond(controller.uploadMultiple, req);
    assert.deepEqual(response.body.data.images, [image]);
    assert.equal(saved[0].store_id, storeId);
    assert.equal(saved[0].file_path, image.url);
    assert.equal((await respond(controller.delete, req)).status, 404);
    assert.deepEqual(deleted, { id: uploadId, store_id: storeId });
});
