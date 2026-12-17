import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Monitor, Smartphone, Sparkles, RotateCcw } from 'lucide-react';
import StorelyBrand from '../components/common/StorelyBrand';
import { motion, MotionConfig } from 'motion/react';
import BuildProgress from '../components/BuildProgress';
import RevealPreview from '../components/RevealPreview';
import CatalogReview from '../components/CatalogReview';
import { photoUrl, preparePage } from '../utils/catalog';
import { designFor, directions } from '../utils/design';
import { readSections, catalogSummary } from '../utils/buildStream';
import api, { API_BASE_URL } from '../services/api';
import storeService from '../services/storeService';
import useAuthStore from '../store/authStore';
import { draftKey, readDraft, storePayload } from '../utils/storeDraft';
import './StoreBuilder.css';
import './StoreReveal.css';

const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
function subscribeMotion(listener) {
    motionPreference.addEventListener('change', listener);
    return () => motionPreference.removeEventListener('change', listener);
}

const examples = {
    Perfume: 'Design Maison Noir, a luxury Parisian perfume house with an editorial ink and gold palette.',
    Toys: 'Happy Planet sells colorful wooden toys. Make it playful with rich blue and sunflower yellow.',
    Audio: 'Create Pulse, a minimal technical shop for studio headphones with graphite and electric blue.',
    Streetwear: 'Create NOIR, a Cairo streetwear label for oversized hoodies and heavyweight tees. Use midnight blue and charcoal.',
    Coffee: 'Build Ember, a small batch coffee roaster selling single origins and brewing tools. Use warm espresso and copper.',
    Homeware: 'Create Forma, a collection of handmade ceramic bowls and sculptural vases in olive and clay tones.'
};

const samples = [{
    prompt: examples.Coffee,
    brand: { name: 'Ember', color: '#381b17', accent: '#ab552e', direction: 'artisan', artwork: 'coffee', flow: 'story-first' },
    page: { title: 'A slower morning.', subtitle: 'Small batches of single-origin coffee, roasted in Cairo.', story: 'From our roastery to your kitchen, one bag at a time.', collection: 'The morning ritual', ideas: ['Yirgacheffe beans', 'Stoneware dripper', 'House espresso'] }
}, {
    prompt: examples.Perfume,
    brand: { name: 'Maison Noir', color: '#241b1a', accent: '#d5ae69', direction: 'editorial', artwork: 'fragrance', flow: 'shop-first' },
    page: { title: 'Paris, after dark.', subtitle: 'Amber, iris and the last light of the evening.', story: 'A collection of scents drawn from the streets of Paris.', collection: 'Eau de parfum', ideas: ['Minuit', 'Iris brut', 'Ambre'] }
}, {
    prompt: examples.Toys,
    brand: { name: 'Happy Planet', color: '#232275', accent: '#ffbf18', direction: 'playful', artwork: 'blocks', flow: 'catalog' },
    page: { title: 'Little builders, big ideas.', subtitle: 'Colorful wooden shapes for open-ended play.', collection: 'Ready to play', ideas: ['Stacking arches', 'Puzzle town', 'Shape sorter'] }
}, {
    prompt: examples.Audio,
    brand: { name: 'Pulse', color: '#161c28', accent: '#438afa', direction: 'precision', artwork: 'audio', flow: 'catalog' },
    page: { title: 'Hear every layer.', subtitle: 'Studio headphones for tracking, mixing and mastering.', collection: 'Headphones', ideas: ['Monitor 01', 'Reference 02', 'Studio 03'] }
}];

function makeSlug(name) {
    const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'store';
    return base + '-' + crypto.getRandomValues(new Uint32Array(1))[0].toString(36);
}

export default function StoreBuilder() {
    const navigate = useNavigate();
    const { isAuthenticated, user, setStore } = useAuthStore();
    const [draft, setDraft] = useState(readDraft);
    const [prompt, setPrompt] = useState(draft.prompt || '');
    const [busy, setBusy] = useState('');
    const [error, setError] = useState('');
    const [mobile, setMobile] = useState(false);
    const [partial, setPartial] = useState({});
    const [expanded, setExpanded] = useState(true);
    const [skip, setSkip] = useState(false);
    const [take, setTake] = useState(0);
    const reduced = useSyncExternalStore(subscribeMotion, () => motionPreference.matches);
    const animate = !skip && !reduced;
    const request = useRef(null);
    useEffect(() => () => request.current?.abort(), []);
    const { brand, page } = draft;
    const hero = page || partial.hero;
    const catalog = page || partial.catalog;

    function reveal() {
        setExpanded(false);
        setError('');
    }
    const design = brand && designFor(brand);

    async function generate(event) {
        event.preventDefault();
        setError('');
        let next = { prompt: prompt.trim() };
        if (brand && !page && draft.prompt === next.prompt) next = draft;
        const controller = new AbortController();
        request.current = controller;
        setDraft(next);
        setPartial({});
        setTake(n => n + 1);
        setBusy('Building');
        const timeout = setTimeout(() => controller.abort(), 62000);
        try {
            if (!next.brand) {
                const result = await api.post('/onboarding/preview', next, { timeout: 30000, signal: controller.signal });
                if (!result.success) throw new Error(result.error);
                next = { ...next, brand: result.data };
                setDraft(next);
            }
            const response = await fetch(API_BASE_URL + '/onboarding/preview', {
                method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
                body: JSON.stringify(next), signal: controller.signal
            });
            const result = await readSections(response, sections => setPartial({
                hero: sections.hero && { ...sections.hero, image: photoUrl(sections.hero.heroPhoto, 1400) },
                catalog: sections.catalog && preparePage(sections.catalog)
            }));
            setDraft({ ...next, page: preparePage(result), slug: makeSlug(next.brand.name) });
            reveal();
        } catch (err) {
            setError(controller.signal.aborted ? 'Preview timed out. Please retry.' : err.message || 'Preview unavailable. Try again.');
        } finally {
            clearTimeout(timeout);
            setBusy('');
        }
    }

    function resume(path) {
        try {
            sessionStorage.setItem(draftKey, JSON.stringify(draft));
            sessionStorage.setItem('storely:resume', 'yes');
            navigate(path);
        } catch {
            setError('Allow session storage to keep this draft through sign-in.');
        }
    }

    async function save() {
        if (!isAuthenticated) return resume('/register');
        setBusy('Saving');
        setError('');
        try {
            const result = await storeService.createStore(storePayload(draft, user.email));
            if (!result.success) throw new Error(result.error);
            setStore(result.data);
            sessionStorage.removeItem(draftKey);
            navigate('/dashboard/customize', { replace: true });
        } catch (err) {
            setError(err.message || 'Could not save this store.');
        } finally {
            setBusy('');
        }
    }

    const preview = !!(brand || busy);
    const focus = page && !expanded;
    const layout = animate ? 'position' : false;
    return <MotionConfig reducedMotion={animate ? 'never' : 'always'} transition={{ type: 'spring', stiffness: 245, damping: 30 }}>
        <main className="builder" data-motion={animate ? 'on' : 'off'}>
        <header><Link to={isAuthenticated ? '/dashboard' : '/'}><StorelyBrand /></Link>
            {page && !isAuthenticated ? <button onClick={() => resume('/login')}>Sign in</button> :
                <Link to={isAuthenticated ? '/create-store/manual' : '/login'}>{isAuthenticated ? 'Set up manually' : 'Sign in'}</Link>}
        </header>
        {focus && <section className="build-finish" aria-live="polite">
            <Sparkles size={24}/><div><h1>{brand.name} is ready to review</h1>
            <span>{catalogSummary(page)}</span></div>
            <button onClick={() => setExpanded(true)}>Customize & save <ArrowRight size={16}/></button>
        </section>}
        <div data-focus={focus ? "yes" : "no"} className={preview ? 'build-workspace' : 'build-intro'}>
            <motion.section layout={layout} hidden={!!focus} className="build-controls">
                <h1>{page ? 'Your first draft' : preview ? 'Building your store' : 'What do you want to sell?'}</h1>
                {!preview && <p>Describe your brand, products and style. Preview your store before signing up.</p>}
                <motion.form layout={animate} onSubmit={generate}>
                    <textarea aria-label="Describe your store" required minLength={8} maxLength={800}
                        placeholder="A ceramics studio called Forma, with earthy colors and handmade tableware…"
                        value={prompt} disabled={!!busy} onChange={e => setPrompt(e.target.value)} />
                    <button disabled={!!busy || prompt.trim().length < 8}>{busy === 'Building' ? 'Generating…' : page ? 'Regenerate' : brand ? 'Retry preview' : 'Build my store'} <ArrowRight size={17}/></button>
                </motion.form>
                {!preview && <div className="build-examples">{Object.entries(examples).map(([label, text]) =>
                    <button key={label} onClick={() => setPrompt(text)}>{label}</button>)}</div>}
                {preview && !page && <BuildProgress {...{ brand, design, hero, catalog, error }}/>}
                {page && <button className="build-link" onClick={reveal}>Expand preview</button>}
                {error && <p role="alert">{error}</p>}
                {!busy && <div className="build-samples">Explore samples
                    {samples.map(sample => <button key={sample.brand.name} onClick={() => {
                    setTake(n => n + 1);
                    setPartial({});
                    reveal();
                    setDraft({ ...sample, page: preparePage(sample.page, sample.brand.artwork), slug: makeSlug(sample.brand.name) });
                    setPrompt(sample.prompt);
                    setError('');
                }}>{sample.brand.name}</button>)}</div>}
                {page && <>
                    <label>Store name<input value={brand.name} maxLength={80} disabled={!!busy}
                        onChange={e => setDraft({ ...draft, brand: { ...brand, name: e.target.value } })}/></label>
                    <label>Design direction<select value={design.direction} disabled={!!busy}
                        onChange={e => setDraft({ ...draft, brand: { ...brand, direction: e.target.value } })}>
                        {Object.entries(directions).map(([key, profile]) => <option key={key} value={key}>{profile.label}</option>)}
                    </select></label>
                    {page.story && <label>Homepage order<select value={brand.flow || 'shop-first'}
                        onChange={e => setDraft({ ...draft, brand: { ...brand, flow: e.target.value } })}>
                        <option value="story-first">Story before products</option><option value="shop-first">Products before story</option>
                        <option value="catalog">Products only</option>
                    </select></label>}
                    {page.products ? <CatalogReview key={draft.slug} page={page}
                        onChange={updated => setDraft({ ...draft, page: updated })}/>
                        : <p>Regenerate this draft to add a catalog.</p>}
                    <button className="build-save" disabled={!!busy || brand.name.trim().length < 2 || prompt.trim() !== draft.prompt}
                        onClick={save}>{busy || (isAuthenticated ? 'Create & customize' : 'Sign up to save')} <ArrowRight size={17}/></button>
                    {prompt.trim() !== draft.prompt && <p>Regenerate to apply your edited prompt.</p>}
                    {!isAuthenticated && <button className="build-link" onClick={() => resume('/login')}>Already registered? Sign in to save</button>}
                </>}
            </motion.section>
            {preview && <motion.section layout={animate} initial={animate ? { opacity: 0, y: 16 } : false} animate={{ opacity: 1, y: 0 }} className="build-stage" aria-label="Store preview">
                <div className="build-tools"><span>{error && !page ? 'Partial preview' : 'Live preview'}</span>
                    {!reduced && animate && <button className="skip-motion" onClick={() => setSkip(true)}>Skip animations</button>}
                    {page && !reduced && <button title="Replay reveal" aria-label="Replay reveal" onClick={() => { setSkip(false); setTake(n => n + 1); }}><RotateCcw size={16}/></button>}
                    <button aria-label="Desktop preview" aria-pressed={!mobile} onClick={() => setMobile(false)}><Monitor size={18}/></button>
                    <button aria-label="Mobile preview" aria-pressed={mobile} onClick={() => setMobile(true)}><Smartphone size={18}/></button>
                </div>
                <RevealPreview key={take} {...{ brand, design, hero, catalog, mobile }} motion={animate} ready={!!page}/>
            </motion.section>}
        </div>
    </main></MotionConfig>;
}
