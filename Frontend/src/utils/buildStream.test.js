import test from 'node:test';
import assert from 'node:assert/strict';
import { readSections, catalogSummary } from './buildStream.js';

function stream(...events) {
    const bytes = new TextEncoder().encode(events.map(e => 'data: ' + JSON.stringify(e) + '\n\n').join(''));
    const body = new ReadableStream({
        start(controller) {
            for (const byte of bytes) controller.enqueue(Uint8Array.of(byte));
            controller.close();
        }
    });
    return new Response(body, { headers: { 'Content-Type': 'text/event-stream' } });
}
const hero = { stage: 'hero', data: { title: 'Café ☕' } };
const catalog = { stage: 'catalog', data: { products: [{ name: 'Roast', category: 'Beans' }], currency: 'EGP' } };

test('split UTF-8 and either section order produce the same draft', async () => {
    for (const events of [[hero, catalog], [catalog, hero]]) {
        const snapshots = [];
        const result = await readSections(stream(...events), data => snapshots.push(data));
        assert.deepEqual(Object.keys(snapshots[0]), [events[0].stage]);
        assert.equal(result.title, hero.data.title);
        assert.deepEqual(result.ideas, ['Roast']);
        assert.equal(catalogSummary(result), '1 product · 1 category · EGP');
    }
});

test('interrupted builds never become completed drafts', async () => {
    await assert.rejects(readSections(stream(hero, { stage: 'error', data: 'catalog' }), () => {}), /catalog/);
    await assert.rejects(readSections(stream(catalog), () => {}), /hero/);
    await assert.rejects(readSections(new Response('{"message":"Rate limited"}', { status: 429 })), /Rate limited/);
});

test('summary counts reviewed items and normalized categories', () => {
    assert.equal(catalogSummary({ products: [{category:'Tea'}, {category:' tea '}, {category:'Coffee', include:false}], currency:'USD' }),
        '2 products · 1 category · USD');
});
