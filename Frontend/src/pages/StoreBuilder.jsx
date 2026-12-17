import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Circle, LoaderCircle, Monitor, Smartphone, ShoppingBag } from 'lucide-react';
import StorelyBrand from '../components/common/StorelyBrand';
import api from '../services/api';
import storeService from '../services/storeService';
import useAuthStore from '../store/authStore';
import { draftKey, readDraft, storePayload } from '../utils/storeDraft';
import './StoreBuilder.css';

const examples = {
    Streetwear: 'Create NOIR, a Cairo streetwear label for oversized hoodies and heavyweight tees. Use midnight blue and charcoal.',
    Coffee: 'Build Ember, a small batch coffee roaster selling single origins and brewing tools. Use warm espresso and copper.',
    Homeware: 'Create Forma, a collection of handmade ceramic bowls and sculptural vases in olive and clay tones.'
};

const sample = {
    prompt: examples.Coffee,
    brand: { name: 'Ember', color: '#381b17', accent: '#ab552e' },
    page: { title: 'A slower morning.', subtitle: 'Small batches of single-origin coffee, roasted in Cairo.', collection: 'The morning ritual', ideas: ['Yirgacheffe beans', 'Stoneware dripper', 'House espresso'] }
};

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
                next = { ...next, [stage]: result.data };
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
                {preview && <ol aria-live="polite">{['Brand & colors', 'Homepage & product ideas'].map((label, i) => {
                    const done = i ? page : brand;
                    const Icon = done ? Check : busy && (!i || brand) ? LoaderCircle : Circle;
                    return <li key={label}><Icon size={17} className={Icon === LoaderCircle ? 'build-spin' : ''}/>{label} {done && '· Ready'}</li>;
                })}</ol>}
                {error && <p role="alert">{error}</p>}
                {!page && !busy && <button className="build-link" onClick={() => {
                    setDraft({ ...sample, slug: makeSlug(sample.brand.name) });
                    setPrompt(sample.prompt);
                    setError('');
                }}>Explore a sample coffee store</button>}
                {page && <>
                    <label>Store name<input value={brand.name} maxLength={80} disabled={!!busy}
                        onChange={e => setDraft({ ...draft, brand: { ...brand, name: e.target.value } })}/></label>
                    <p>Save the name, palette and homepage copy. Product ideas are examples only.</p>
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
                <article className={mobile ? 'build-phone' : ''} style={{ '--ink': brand?.color, '--accent': brand?.accent }}>
                    {brand ? <div className="build-nav"><strong>{brand.name}</strong><i/><i/><ShoppingBag size={19}/></div> : <div className="build-placeholder"/>}
                    {page ? <>
                        <div className="build-hero"><h2>{page.title}</h2><p>{page.subtitle}</p></div>
                        <div className="build-grid"><h3>{page.collection}</h3>
                            {page.ideas.map((item, i) => <div key={i}><small>Idea 0{i+1}</small>{item}</div>)}
                        </div>
                    </> : <div className="build-placeholder build-banner"/>}
                </article>
            </section>}
        </div>
    </main>;
}
