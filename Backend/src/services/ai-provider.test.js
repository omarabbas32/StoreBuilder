const test = require('node:test');
const assert = require('node:assert/strict');
const AIService = require('./ai.service');
const OnboardingService = require('./onboarding.service');
const OnboardingController = require('../controllers/onboarding.controller');

let savedEnv;
const envKeys = ['AI_PROVIDER', 'GROQ_MODEL', 'GROQ_API_KEY', 'GEMINI_API_KEY'];
test.beforeEach(() => {
    savedEnv = Object.fromEntries(envKeys.map(key => [key, process.env[key]]));
    for (const key of envKeys) delete process.env[key];
    process.env.AI_PROVIDER = 'groq';
});
test.afterEach(() => {
    for (const key of envKeys) {
        if (savedEnv[key] === undefined) delete process.env[key];
        else process.env[key] = savedEnv[key];
    }
});
const messages = [{ role: 'user', content: 'Help me name my store' }];
function stubGroq(service, calls) {
    service.groq = { chat: { completions: { create: async request => {
        calls.push(request);
        return { choices: [{ message: { content: JSON.stringify({ message: 'How about Studio?', actions: [] }) } }] };
    } } } };
}

test('omitting provider follows AI_PROVIDER through controller and onboarding service', async () => {
    const ai = new AIService();
    const calls = [];
    stubGroq(ai, calls);
    const onboarding = new OnboardingService({ storeService: { getStoresByOwner: async () => [] }, aiService: ai });
    const controller = new OnboardingController(onboarding);
    const result = await new Promise((resolve, reject) => controller.assistantChat(
        { body: { messages }, user: { id: 'user-1' } },
        { status: () => ({ json: resolve }) }, reject
    ));
    assert.equal(result.data.success, true);
    assert.equal(calls[0].model, 'openai/gpt-oss-120b');
});

test('GROQ_MODEL override is used by onboarding and dashboard requests', async () => {
    process.env.GROQ_MODEL = ' custom-supported-model ';
    const service = new AIService();
    const calls = [];
    stubGroq(service, calls);
    await service._callProvider('groq', messages, { questions: [] });
    await service.assistantChat(messages, {});
    assert.deepEqual(calls.map(call => call.model), ['custom-supported-model', 'custom-supported-model']);
});

test('explicit Gemini selection can fall back to the supported Groq model', async (t) => {
    t.mock.method(console, 'warn', () => {});
    const service = new AIService();
    const calls = [];
    stubGroq(service, calls);
    assert.equal((await service.assistantChat(messages, {}, 'gemini')).success, true);
    assert.equal(calls[0].model, 'openai/gpt-oss-120b');
});

test('unavailable Groq models produce an actionable error without leaking upstream details', async (t) => {
    t.mock.method(console, 'error', () => {});
    const service = new AIService();
    service.groq = { chat: { completions: { create: async () => {
        throw Object.assign(new Error('provider failure with private diagnostics'), { error: { error: { code: 'model_not_found' } } });
    } } } };
    const result = await service.assistantChat(messages, {});
    assert.equal(result.success, false);
    assert.match(result.error, /GROQ_MODEL/);
    assert.doesNotMatch(result.error, /private diagnostics|10 seconds/);
});
