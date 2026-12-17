const test = require('node:test');
const assert = require('node:assert/strict');
const handler = require('./store-preview');

test('stream independently validated sections and count both calls against the limit', async () => {
    let finishHero;
    const pending = new Promise(resolve => { finishHero = resolve; });
    const create = async ({ messages }) => {
        if (messages[0].content.includes('heroPhoto')) await pending;
        return { choices: [{ message: { content: JSON.stringify(page) } }] };
    };
    const send = handler({ groq: { chat: { completions: { create } } } });
    const events = [];
    const req = { ip: 'test', headers: { accept: 'text/event-stream' }, body: { prompt, brand } };
    const res = {
        set(headers) { assert.equal(headers['X-Accel-Buffering'], 'no'); },
        flushHeaders() {},
        write(line) { events.push(JSON.parse(line.slice(6))); },
        end() {},
        status(code) { this.code = code; return this; },
        json() {}
    };
    const building = send(req, res);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(events[0].stage, 'catalog');
    assert.equal(events[0].data.title, undefined);
    finishHero();
    await building;
    assert.equal(events[1].stage, 'hero');
    assert.equal(events[1].data.products, undefined);
    for (let i = 0; i < 5; i++) await send(req, res);
    assert.equal(res.code, 429);
});

const prompt = 'A new coffee roaster';
const brand = { name: 'Ember', color: '#902233', accent: '#112233' };
const page = { title: 'Wake up', subtitle: 'Fresh every day', collection: 'Shop beans', ideas: ['Light', 'Dark', 'Decaf'] };
page.currency = 'EGP';
page.heroPhoto = 'latte';
page.products = page.ideas.map(name => ({ name, description: 'Fresh roast', category: 'Beans', price: 190, photo: 'beans' }));

function fixture(outputs) {
    const create = async () => ({ choices: [{ message: { content: JSON.stringify(outputs.shift()) } }] });
    const route = handler({ groq: { chat: { completions: { create } } } });
    return async body => {
        const res = {
            code: 200,
            status(code) { this.code = code; return this; },
            json(payload) { this.payload = payload; }
        };
        await route({ body, ip: '127.0.0.1' }, res);
        return res;
    };
}

test('preview returns validated brand then homepage without extra model fields', async () => {
    const send = fixture([{ ...brand, actions: ['ignored'] }, page]);
    assert.deepEqual((await send({ prompt })).payload.data, brand);
    assert.deepEqual((await send({ prompt, brand })).payload.data, page);
});

test('invalid briefs and colors are rejected and malformed output can be retried', async () => {
    const send = fixture([{}, page]);
    assert.equal((await send({ prompt: 'abc' })).code, 400);
    assert.equal((await send({ prompt, brand: { ...brand, color: 'url(foo)' } })).code, 400);
    assert.equal((await send({ prompt, brand })).code, 502);
    assert.equal((await send({ prompt, brand })).code, 200);
});

test('public preview limits provider calls', async () => {
    const send = fixture(Array(10).fill(brand));
    for (let i = 0; i < 10; i++) assert.equal((await send({ prompt })).code, 200);
    assert.equal((await send({ prompt })).code, 429);
});

test('design choices are constrained and generated markup is rejected', async () => {
    const direction = { ...brand, direction: 'playful', artwork: 'blocks', flow: 'shop-first' };
    const send = fixture([direction, { ...page, story: '<b>story</b>' }, { ...brand, direction: 'unknown' }]);
    assert.deepEqual((await send({ prompt })).payload.data, direction);
    assert.equal((await send({ prompt, brand: { ...brand, artwork: 'remote' } })).code, 400);
    assert.equal((await send({ prompt, brand: direction })).code, 502);
    assert.equal((await send({ prompt })).code, 502);
});
