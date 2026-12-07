const test = require('node:test');
const assert = require('node:assert/strict');

process.env.FRONTEND_URL = 'https://storelyy.duckdns.org/';
process.env.JWT_SECRET = 'oauth-controller-test-secret';
const GoogleOAuthController = require('./google-oauth.controller');

const invokeRedirect = (handler, query) => new Promise((resolve, reject) => {
    handler({ query }, { redirect: resolve }, reject);
});

test('all OAuth callback routes return to the configured frontend', async () => {
    const user = { id: 'user-1', email: 'test@example.com', name: 'Test User', role: 'customer' };
    const controller = new GoogleOAuthController({ handleCallback: async () => ({ user }) });
    for (const method of ['customerCallback', 'ownerCallback', 'handleCallback']) {
        const location = new URL(await invokeRedirect(controller[method], { code: 'test-code' }));
        assert.equal(location.origin, 'https://storelyy.duckdns.org');
        assert.equal(location.pathname, '/auth/callback');
        assert.ok(location.searchParams.get('token'));
        assert.equal(JSON.parse(location.searchParams.get('user')).id, user.id);
        assert.equal(location.searchParams.get('role'), method === 'ownerCallback' ? 'owner' : 'customer');
    }
});

test('missing-code and exchange-error redirects also stay on the frontend', async (t) => {
    t.mock.method(console, 'error', () => {});
    const controller = new GoogleOAuthController({ handleCallback: async () => { throw new Error('Exchange failed & retry'); } });
    for (const method of ['customerCallback', 'ownerCallback', 'handleCallback']) {
        for (const query of [{}, { code: 'test-code' }]) {
            const location = new URL(await invokeRedirect(controller[method], query));
            assert.equal(location.origin, 'https://storelyy.duckdns.org');
            assert.equal(location.pathname, '/auth/callback');
            assert.equal(location.searchParams.get('error'), query.code ? 'Exchange failed & retry' : 'missing_code');
        }
    }
});

test('generic callback preserves the owner role from state', async () => {
    let receivedRole;
    const controller = new GoogleOAuthController({ handleCallback: async (code, role) => {
        receivedRole = role;
        return { user: { id: 'owner-1', role: 'owner' } };
    } });
    const state = Buffer.from(JSON.stringify({ role: 'owner' })).toString('base64');
    const location = new URL(await invokeRedirect(controller.handleCallback, { code: 'test-code', state }));
    assert.equal(receivedRole, 'owner');
    assert.equal(location.searchParams.get('role'), 'owner');
});
