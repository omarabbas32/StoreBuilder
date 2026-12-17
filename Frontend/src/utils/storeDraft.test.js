import test from 'node:test';
import assert from 'node:assert/strict';
import { storePayload } from './storeDraft.js';

test('only reviewed branding and storefront content enter the store payload', () => {
    const draft = {
        prompt: 'Private brief', slug: 'ember-1',
        brand: { name: ' Ember ', color: '#112233', accent: '#ffeecc' },
        page: { title: 'Hello', subtitle: 'Welcome', collection: 'Coffee', ideas: ['Sample inventory'] }
    };
    const payload = storePayload(draft, 'owner@example.com');
    assert.equal(payload.name, 'Ember');
    assert.equal(payload.slug, draft.slug);
    assert.equal(payload.settings.componentContent.hero.gradientEnd, draft.brand.accent);
    assert.equal(payload.settings.componentContent['product-grid'].title, 'Coffee');
    assert.doesNotMatch(JSON.stringify(payload), /Private brief|Sample inventory/);
});
