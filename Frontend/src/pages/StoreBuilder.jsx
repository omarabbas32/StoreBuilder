import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Circle, LoaderCircle, Monitor, Smartphone, ShoppingBag } from 'lucide-react';
import StorelyBrand from '../components/common/StorelyBrand';
import DesignHero from '../components/storefront/DesignHero';
import CatalogReview, { CatalogCards } from '../components/CatalogReview';
import { preparePage } from '../utils/catalog';
import { designFor, designStyle, directions, middleSections } from '../utils/design';
import api from '../services/api';
import storeService from '../services/storeService';
import useAuthStore from '../store/authStore';
import { draftKey, readDraft, storePayload } from '../utils/storeDraft';
import './StoreBuilder.css';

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
    const { brand, page } = draft;
    const design = brand && designFor(brand);

    async function generate(event) {
        event.preventDefault();
        setError('');
        let next = { prompt: prompt.trim() };
        if (brand && !page && draft.prompt === next.prompt) next = draft;
        setDraft(next);
        setBusy('Building');
        try {
            for (const stage of ['brand', 'page']) {
                if (next[stage]) continue;
                const result = await api.post('/onboarding/preview', next, { timeout: 30000 });
                if (!result.success) throw new Error(result.error);
                next = { ...next, [stage]: stage === 'page' ? preparePage(result.data) : result.data };
                setDraft(next);
            }
            setDraft({ ...next, slug: makeSlug(next.brand.name) });
        } catch (err) {
            setError(err.message || 'Preview unavailable. Try again.');
        } finally {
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
    return <main className="builder">
        <header><Link to={isAuthenticated ? '/dashboard' : '/'}><StorelyBrand /></Link>
            {page && !isAuthenticated ? <button onClick={() => resume('/login')}>Sign in</button> :
                <Link to={isAuthenticated ? '/create-store/manual' : '/login'}>{isAuthenticated ? 'Set up manually' : 'Sign in'}</Link>}
        </header>
        <div className={preview ? 'build-workspace' : 'build-intro'}>
            <section className="build-controls">
                <h1>{page ? 'Your first draft' : preview ? 'Building your store' : 'What do you want to sell?'}</h1>
                {!preview && <p>Describe your brand, products and style. Preview your store before signing up.</p>}
                <form onSubmit={generate}>
                    <textarea aria-label="Describe your store" required minLength={8} maxLength={800}
                        placeholder="A ceramics studio called Forma, with earthy colors and handmade tableware…"
                        value={prompt} disabled={!!busy} onChange={e => setPrompt(e.target.value)} />
                    <button disabled={!!busy || prompt.trim().length < 8}>{busy === 'Building' ? 'Generating…' : page ? 'Regenerate' : brand ? 'Retry preview' : 'Build my store'} <ArrowRight size={17}/></button>
                </form>
                {!preview && <div className="build-examples">{Object.entries(examples).map(([label, text]) =>
                    <button key={label} onClick={() => setPrompt(text)}>{label}</button>)}</div>}
                {preview && <ol aria-live="polite">{['Brand & colors', 'Homepage & catalog'].map((label, i) => {
                    const done = i ? page : brand;
                    const Icon = done ? Check : busy && (!i || brand) ? LoaderCircle : Circle;
                    return <li key={label}><Icon size={17} className={Icon === LoaderCircle ? 'build-spin' : ''}/>{label} {done && '· Ready'}</li>;
                })}</ol>}
                {error && <p role="alert">{error}</p>}
                {!busy && <div className="build-samples">Explore samples
                    {samples.map(sample => <button key={sample.brand.name} onClick={() => {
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
            </section>
            {preview && <section className="build-stage" aria-label="Store preview">
                <div className="build-tools"><span>Live preview</span>
                    <button aria-label="Desktop preview" aria-pressed={!mobile} onClick={() => setMobile(false)}><Monitor size={18}/></button>
                    <button aria-label="Mobile preview" aria-pressed={mobile} onClick={() => setMobile(true)}><Smartphone size={18}/></button>
                </div>
                <article className={mobile ? 'build-phone' : ''} data-direction={design?.direction}
                    style={{ ...designStyle(design, brand?.color), '--ink': brand?.color, '--accent': brand?.accent }}>
                    {brand ? <div className="build-nav"><strong>{brand.name}</strong><i/><i/><ShoppingBag size={19}/></div> : <div className="build-placeholder"/>}
                    {page ? <>
                        <DesignHero design={design} image={page.image} title={<h2 className="ds-title">{page.title}</h2>}
                            subtitle={<p className="ds-subtitle">{page.subtitle}</p>}
                            action={<a className="ds-action" href="#draft-products">Shop collection</a>}/>
                        {middleSections(brand, page).map(type => type === 'highlight'
                            ? <p key={type} className="ds-story">{page.story}</p>
                            : <div key={type} className="build-grid" id="draft-products"><h3>{page.collection}</h3>
                            {page.products ? <CatalogCards page={page}/> : page.ideas.map((item, i) => <div key={i}>{item}</div>)}
                        </div>)}
                        <div className="ds-footer">© {brand.name}</div>
                    </> : <div className="build-placeholder build-banner"/>}
                </article>
            </section>}
        </div>
    </main>;
}
