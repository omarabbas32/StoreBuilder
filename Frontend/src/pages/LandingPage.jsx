import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowRight, Check, Globe2, LayoutTemplate, Menu, Package, Palette, ShoppingBag, Sparkles, Store, X, Zap } from 'lucide-react';
import storeService from '../services/storeService';
import './LandingPage.css';

const palettes = [
    { name: 'Sand', color: '#e6ddcd', accent: '#65523c' },
    { name: 'Lilac', color: '#ddd5f3', accent: '#6550a0' },
    { name: 'Mint', color: '#d4e5d9', accent: '#3f6d53' },
];
const Brand = () => <span className="lp-brand"><span className="lp-brand-mark"><ShoppingBag size={20} strokeWidth={2.2} /></span>storely<span className="lp-brand-dot">.</span></span>;
const features = [
    { title: 'A head start, courtesy of AI.', text: 'Talk through your idea. Get help shaping your store, writing descriptions, and finding your direction.', icon: Sparkles, type: 'ai', label: 'YOUR CREATIVE SIDEKICK' },
    { title: 'Built to fit your kind of brand.', text: 'Pick a theme. Find your colors. Move things around. Make every detail feel unmistakably yours.', icon: LayoutTemplate, type: 'design', label: 'ROOM TO MAKE IT YOURS' },
    { title: 'The big picture. The little details.', text: 'Keep products, categories, inventory, and orders together. Spend more time on what you love.', icon: Package, type: 'manage', label: 'A HOME FOR YOUR BUSINESS' },
];
const steps = [
    { title: 'Tell us your idea.', text: 'A name, a vision, a spark. Start with what you have and let the AI assistant help with the rest.', icon: Sparkles },
    { title: 'Find your look.', text: 'Choose a theme, add your products, and play with the details until it feels just right.', icon: Palette },
    { title: 'Make your entrance.', text: 'Share your store link, welcome your first visitors, and give your idea a place to grow.', icon: Zap },
];

export default function LandingPage() {
    const [menuOpen, setMenuOpen] = useState(false);
    const [palette, setPalette] = useState(palettes[0]);
    const [stores, setStores] = useState([]);
    const [status, setStatus] = useState('loading');
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        let active = true;
        setStatus('loading');
        (async () => {
            try {
                const result = await storeService.getAllStores({ limit: 3 });
                if (!result.success || !Array.isArray(result.data)) throw new Error('Invalid stores response');
                if (active) {
                    setStores(result.data.filter(store => store?.id && store?.slug).slice(0, 3));
                    setStatus('ready');
                }
            } catch {
                if (active) setStatus('error');
            }
        })();
        return () => { active = false; };
    }, [retry]);

    return (
        <div className="landing-page">
            <a className="lp-skip" href="#main-content">Skip to content</a>
            <header className="lp-header"><div className="lp-container lp-nav">
                <Link to="/" aria-label="Storely home"><Brand /></Link>
                <nav className={`lp-nav-links${menuOpen ? ' is-open' : ''}`} id="landing-navigation" aria-label="Main navigation">
                    <a href="#possibilities" onClick={() => setMenuOpen(false)}>Why Storely</a>
                    <a href="#how-it-works" onClick={() => setMenuOpen(false)}>How it works</a>
                    <a href="#made-with-storely" onClick={() => setMenuOpen(false)}>Explore stores</a>
                </nav>
                <div className="lp-nav-actions">
                    <Link className="lp-login" to="/login">Log in <ArrowUpRight size={15} /></Link>
                    <Link className="lp-button lp-button-dark lp-nav-cta" to="/register">Start creating <ArrowRight size={16} /></Link>
                    <button className="lp-menu-toggle" type="button" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} aria-controls="landing-navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={22} /> : <Menu size={22} />}</button>
                </div>
            </div></header>
            <main id="main-content">
                <section className="lp-hero lp-container" aria-labelledby="hero-title">
                    <div className="lp-hero-copy">
                        <span className="lp-eyebrow"><span className="lp-live-dot" /> YOUR AI-ASSISTED STORE BUILDER</span>
                        <h1 id="hero-title">Your store.<br /><span>Built with AI.</span><br />Made yours.</h1>
                        <p>Tell Storely what you want to sell. Your AI assistant helps you create your store, write product descriptions, and shape your design. You make it your own.</p>
                        <div className="lp-hero-actions"><Link to="/register" className="lp-button lp-button-violet">Build with AI <ArrowUpRight size={20} /></Link><Link to="/demo" className="lp-text-link">Take a look around <ArrowRight size={18} /></Link></div>
                        <div className="lp-hero-notes"><span><Check size={15} /> No coding needed</span><span><Check size={15} /> Your brand, your rules</span></div>
                    </div>
                    <div className="lp-hero-art">
                        <div className="lp-orbit" aria-hidden="true" />
                        <div className="lp-art-note"><Sparkles size={15} /> Your idea. <em>A little help from AI.</em></div>
                        <div className="lp-browser" style={{ '--preview-color': palette.color, '--preview-accent': palette.accent }}>
                            <div className="lp-browser-chrome"><span className="lp-window-dots"><i /><i /><i /></span><span><Globe2 size={11} /> your-brand.storely</span><ArrowUpRight size={13} /></div>
                            <div className="lp-demo-nav"><strong>aeterna<span> / </span></strong><span>Objects for everyday living</span><ShoppingBag size={15} /></div>
                            <div className="lp-demo-image"><img src="/assets/library/asset-3.png" alt="Example fashion storefront featuring a sunlit studio, clothing, and home objects" width="1024" height="1024" fetchpriority="high" /><div className="lp-demo-caption"><span>THE EVERYDAY COLLECTION</span><h2>Less ordinary.<br />More you.</h2><Link to="/demo">Explore the demo <ArrowUpRight size={13} /></Link></div></div>
                            <div className="lp-demo-bottom"><span>Thoughtfully chosen. Beautifully yours.</span><span>01 / 03</span></div>
                        </div>
                        <div className="lp-palette-card"><span className="lp-palette-icon"><Palette size={18} /></span><div><strong>A little more you.</strong><span>Try a color palette</span></div><div className="lp-swatches">{palettes.map(item => <button key={item.name} type="button" title={item.name} aria-label={`Preview ${item.name} palette`} aria-pressed={palette.name === item.name} onClick={() => setPalette(item)} style={{ background: item.color }}>{palette.name === item.name && <Check size={13} />}</button>)}</div></div>
                        <div className="lp-made-stamp" aria-hidden="true"><Sparkles size={20} /><span>MADE<br />BY YOU.</span></div>
                    </div>
                </section>
                <div className="lp-capabilities"><div className="lp-container"><span>Small beginnings.<br /><strong>Big possibilities.</strong></span><span><Sparkles size={19} /> AI-assisted setup</span><span><Palette size={19} /> Make it your own</span><span><ShoppingBag size={19} /> Sell your way</span><span><Globe2 size={19} /> Share with the world</span></div></div>
                <section className="lp-section lp-container" id="possibilities" aria-labelledby="possibilities-title">
                    <div className="lp-section-heading"><div><span className="lp-eyebrow">LESS FRICTION. MORE CREATING.</span><h2 id="possibilities-title">You bring the idea.<br />We'll bring the tools.</h2></div><p>Everything you need to turn your vision into a shopping experience that feels like you.</p></div>
                    <div className="lp-feature-grid">{features.map(({ title, text, icon: Icon, type, label }) => <article key={type} className={`lp-feature lp-feature-${type}`}><span className="lp-feature-icon"><Icon size={23} /></span><h3>{title}</h3><p>{text}</p>
                        {type === 'ai' ? <div className="lp-chat-preview" aria-label="Example AI conversation"><span>I want to open a homeware store.</span><div><Sparkles size={15} /><span>Let's bring your vision to life.</span><i /><i /><i /></div></div> : type === 'design' ? <div className="lp-design-preview" aria-hidden="true"><div><i /><i /><i /></div><img src="/assets/library/asset-1.png" alt="" loading="lazy" width="1024" height="1024" /><span>YOUR BRAND. YOUR CANVAS. <ArrowUpRight size={17} /></span></div> : <div className="lp-order-preview"><span><span className="lp-order-icon"><ShoppingBag size={18} /></span><strong>Your next chapter</strong><Check size={16} /></span><div><span>Products</span><span>Orders</span><span>Your store</span></div><div className="lp-mini-bars" aria-hidden="true">{[40, 65, 48, 82, 62, 91, 75].map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}</div><small>Illustrative dashboard preview</small></div>}
                        <span className="lp-feature-label">{label}</span>
                    </article>)}</div>
                </section>
                <section className="lp-process" id="how-it-works" aria-labelledby="process-title"><div className="lp-container"><div className="lp-section-heading"><div><span className="lp-eyebrow">THE FIRST STEP IS YOURS.</span><h2 id="process-title">Less setup.<br />More 'look what I made.'</h2></div><Link to="/register" className="lp-text-link">Let's get you started <ArrowUpRight size={19} /></Link></div><div className="lp-steps">{steps.map(({ title, text, icon: Icon }, index) => <article key={title}><div className="lp-step-top"><span>0{index + 1}</span><Icon size={22} /></div><h3>{title}</h3><p>{text}</p></article>)}</div></div></section>
                <section className="lp-section lp-container" id="made-with-storely" aria-labelledby="stores-title"><div className="lp-section-heading"><div><span className="lp-eyebrow">IN GOOD CREATIVE COMPANY.</span><h2 id="stores-title">Real ideas.<br />Real little corners of the internet.</h2></div><p>Every store starts with someone deciding to give it a go. Explore what they're making.</p></div>
                    {status === 'loading' ? <div className="lp-stores" role="status" aria-label="Loading stores">{[0, 1, 2].map(index => <div className="lp-store-skeleton" key={index} />)}<span className="lp-sr-only">Loading stores...</span></div> : status === 'error' ? <div className="lp-store-empty" role="status"><Store size={28} /><h3>The store gallery is taking a moment.</h3><p>You can still get started while we reconnect.</p><button type="button" className="lp-text-link" onClick={() => setRetry(value => value + 1)}>Try again <ArrowRight size={16} /></button></div> : stores.length ? <div className="lp-stores">{stores.map((store, index) => <Link className={`lp-store lp-store-${index}`} key={store.id} to={`/s/${store.slug}`}><div className="lp-store-cover"><span>{store.name?.slice(0, 1).toUpperCase() || 'S'}</span><span className="lp-store-visit"><ArrowUpRight size={23} /></span><small>MADE WITH STORELY</small></div><div className="lp-store-info"><h3>{store.name}</h3><p>{store.tagline || store.description || 'A world of their own. Step inside.'}</p><span>Explore store <ArrowRight size={16} /></span></div></Link>)}</div> : <div className="lp-store-empty"><Store size={28} /><h3>This could be your corner.</h3><p>Be among the first to bring your idea to life on Storely.</p><Link className="lp-text-link" to="/register">Create your store <ArrowRight size={16} /></Link></div>}
                </section>
                <section className="lp-final lp-container"><div className="lp-final-orb" aria-hidden="true" /><span className="lp-eyebrow">YOUR IDEA. YOUR AI CREATIVE PARTNER.</span><h2>Your next chapter.<br />A little help from <em>AI.</em></h2><p>Let AI help with setup, product copy, and design. Keep control of every detail.</p><Link to="/register" className="lp-button lp-button-lime">Create your store with AI <ArrowUpRight size={20} /></Link><span className="lp-final-note"><Check size={14} /> Your ideas. AI assistance. No coding.</span></section>
            </main>
            <footer className="lp-container lp-footer"><Link to="/" aria-label="Storely home"><Brand /></Link><p>Your AI partner for building a store.</p><nav aria-label="Footer navigation"><Link to="/login">Log in</Link><Link to="/register">Create a store</Link><a href="#main-content">Back to top <ArrowUpRight size={14} /></a></nav><span>© {new Date().getFullYear()} Storely</span></footer>
        </div>
    );
}
