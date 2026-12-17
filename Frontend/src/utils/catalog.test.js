import test from 'node:test';
import assert from 'node:assert/strict';
import { preparePage, photoUrl } from './catalog.js';
import { storePayload } from './storeDraft.js';

test('draft inventory stays private until approved and includes only reviewed fields', () => {
    const brand = { name: 'Ember', color: '#171717', accent: '#cc9900' };
    const page = preparePage({ ideas: ['Coffee', 'Brewer', 'Espresso'], title: 'Morning', collection: 'Beans' }, 'coffee');
    const payload = () => storePayload({ brand, page, slug: 'ember' });
    assert.equal(payload().catalog, undefined);
    assert.equal(payload().settings.currency, 'EGP');
    assert.equal(payload().settings.componentContent.hero.image, photoUrl('latte', 1400));
    page.approved = true;
    page.products[1].include = false;
    page.products[0].price = '199.95';
    page.products[0].stock = '0';
    const { catalog } = payload();
    assert.deepEqual(catalog.map(item => item.name), ['Coffee', 'Espresso']);
    assert.equal(catalog[0].price, 199.95);
    assert.equal(catalog[0].stock, 0);
    assert.equal(catalog[0].image, photoUrl('beans'));
    assert.equal(catalog[0].include, undefined);
    assert.equal(photoUrl('https://example.com/image'), '');
});
