import { useEffect, useRef, useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { designStyle, middleSections } from '../utils/design';
import { CatalogCards } from './CatalogReview';
import DesignHero from './storefront/DesignHero';

function Sequence({ text, words = false }) {
    const parts = words ? text.split(/(\s+)/) : Array.from(text);
    return parts.map((part, i) => /^\s+$/.test(part) ? part :
        <span aria-hidden="true" key={i} style={{ '--delay': Math.min(i, 20) * (words ? 40 : 25) + 'ms' }}>{part}</span>);
}

export default function RevealPreview({ brand, design, hero, catalog, mobile, motion, ready }) {
    const viewport = useRef(null);
    const follow = useRef(true);
    const [failed, setFailed] = useState('');
    const [loaded, setLoaded] = useState('');
    const image = hero?.image;
    useEffect(() => {
        if (!image) return;
        let current = true;
        const photo = new Image();
        photo.onload = () => { if (current) setLoaded(image); };
        photo.onerror = () => { if (current) setFailed(image); };
        photo.src = image;
        return () => { current = false; };
    }, [image]);

    useEffect(() => {
        const view = viewport.current;
        if (!motion || !follow.current || !catalog || !hero) return;
        // Follow the card reveal inside the preview only. Never scroll the document.
        const cards = view.querySelector('#draft-products');
        const reveal = () => {
            if (!follow.current || !cards) return;
            const top = cards.getBoundingClientRect().top - view.getBoundingClientRect().top;
            if (top > view.clientHeight * .62) view.scrollBy({ top: top - view.clientHeight * .28, behavior: 'smooth' });
        };
        const animations = [cards, view.querySelector('.ds-frame')].flatMap(node => node?.getAnimations() || []);
        let active = true;
        Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
            if (active) reveal();
        });
        return () => { active = false; };
    }, [!!hero, !!catalog, motion]);

    const stop = () => {
        follow.current = false;
        const view = viewport.current;
        view.scrollTo({ top: view.scrollTop, behavior: 'instant' });
    };
    const sections = hero ? middleSections(brand, hero) : ['product-grid'];
    return <div className="reveal-viewport" ref={viewport} tabIndex={0} aria-label="Scrollable storefront"
        onWheel={stop} onTouchStart={stop} onPointerDown={stop} onKeyDown={stop}>
        <article className={mobile ? 'build-phone' : ''} data-direction={design?.direction}
            style={{ ...designStyle(design, brand?.color), '--ink': brand?.color, '--accent': brand?.accent }}>
            {brand ? <div className="build-nav"><strong aria-label={brand.name}><Sequence text={brand.name}/></strong><i/><i/><ShoppingBag size={19}/></div> : <div className="build-placeholder"/>}
            {hero ? <DesignHero design={design} image={image && loaded === image && failed !== image ? image : ''}
                title={<h2 className="ds-title" aria-label={hero.title}><Sequence text={hero.title} words/></h2>}
                subtitle={<p className="ds-subtitle">{hero.subtitle}</p>}
                action={<a className="ds-action" href="#draft-products">Shop collection</a>}/>
                : <div className="build-placeholder build-banner"><i/><i/><i/></div>}
            {sections.map(type => type === 'highlight'
                ? <p key={type} className="ds-story">{hero.story}</p>
                : catalog ? <div key={type} className="build-grid" id="draft-products"><h3>{catalog.collection}</h3>
                    {catalog.products ? <CatalogCards page={catalog}/> : catalog.ideas.map((item, i) => <div key={i}>{item}</div>)}
                </div> : <div className="reveal-skeleton" key={type}><i/><i/><i/></div>)}
            {ready && <div className="ds-footer">© {brand.name}</div>}
        </article>
    </div>;
}
