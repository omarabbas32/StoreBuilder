import test from 'node:test';
import assert from 'node:assert/strict';
import { storePayload } from './storeDraft.js';
import { designFor, middleSections } from './design.js';

test('section order and design settings survive the store payload', () => {
    const page = { title: 'Morning', subtitle: 'Fresh coffee', story: 'Our story', collection: 'Coffee' };
    const brand = { name: 'Ember', direction: 'artisan', artwork: 'coffee', color: '#231411', accent: '#ff9988' };
    for (const [flow, expected] of Object.entries({
        'story-first': ['highlight', 'product-grid'],
        'shop-first': ['product-grid', 'highlight'],
        catalog: ['product-grid']
    })) {
        const { settings } = storePayload({ brand: { ...brand, flow }, page });
        assert.deepEqual(settings.components.map(c => c.type), ['navbar', 'hero', ...expected, 'footer']);
        assert.deepEqual(settings.design, designFor(brand));
        assert.equal(settings.componentContent.highlight?.description, flow === 'catalog' ? undefined : page.story);
    }
    assert.deepEqual(middleSections(brand, {}), ['product-grid']);
    assert.equal(designFor({}).direction, 'editorial');
    assert.throws(() => storePayload({ brand: { ...brand, name: '<b>Ember</b>' }, page }), /plain text/);
});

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
