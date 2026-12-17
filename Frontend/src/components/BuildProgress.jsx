import { Check, Circle, LoaderCircle } from 'lucide-react';
import { directions } from '../utils/design';
import { catalogSummary } from '../utils/buildStream';

export default function BuildProgress({ brand, design, hero, catalog, error }) {
    const steps = [
        [brand, brand ? 'Named ' + brand.name : 'Reading your brief'],
        [brand, brand ? directions[design.direction].label + ' typography and palette' : 'Design direction'],
        [hero, hero ? 'Headline and cover selected' : 'Creating the homepage'],
        [catalog, catalog ? catalogSummary(catalog) : 'Organizing products']
    ];
    return <div className="build-progress">
        {brand && <div className="build-specimen" style={{ color: brand.color }}>
            <strong style={{ fontFamily: directions[design.direction].heading }}>{brand.name}</strong>
            {[brand.color, brand.accent].map((color, i) => <span key={i}><i style={{ background: color }}/>{color}</span>)}
        </div>}
        <ol aria-live="polite">{steps.map(([done, text], i) => {
            const active = !error && (i === 0 || (brand && i > 1));
            const Icon = done ? Check : active ? LoaderCircle : Circle;
            return <li key={i}><Icon size={17} className={Icon === LoaderCircle ? 'build-spin' : ''}/>{text}</li>;
        })}</ol>
    </div>;
}
