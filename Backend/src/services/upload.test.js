const test = require('node:test');
const assert = require('node:assert/strict');
const cloudinary = require('../config/cloudinary');
const UploadService = require('./upload.service');

test('multipart uploads use a provider timeout and clean up successful files when a batch fails', async (t) => {
    t.mock.method(cloudinary, 'config', () => ({
        cloud_name: 'test', api_key: 'test', api_secret: 'test'
    }));
    t.mock.method(cloudinary.uploader, 'upload', async (data, options) => {
        assert.ok(options.timeout > 0);
        if (data.endsWith('YmFk')) throw { http_code: 499 };
        return { secure_url: 'https://example.test/image.png', public_id: 'good', bytes: 4 };
    });
    const destroy = t.mock.method(cloudinary.uploader, 'destroy', async () => {});
    const service = new UploadService();
    const file = content => ({ buffer: Buffer.from(content), mimetype: 'image/png', originalname: 'sample.png' });

    assert.deepEqual(await service.uploadFile(file('good')), {
        url: 'https://example.test/image.png', publicId: 'good', size: 4,
        originalName: 'sample.png', format: 'image/png'
    });
    await assert.rejects(service.uploadMultiple([file('good'), file('bad')]), { statusCode: 504 });
    assert.equal(destroy.mock.callCount(), 1);
    assert.equal(destroy.mock.calls[0].arguments[0], 'good');
});
