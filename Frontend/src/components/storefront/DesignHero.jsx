import { useId } from 'react';
import './DesignHero.css';

function Artwork({ type }) {
    const id = useId().replaceAll(':', '');
    const glass = 'url(#' + id + ')';
    return <svg aria-hidden="true" viewBox="0 0 360 340" className="ds-art">
        <defs>
            <linearGradient id={id}>
                <stop stopColor="currentColor"/><stop offset=".09" stopColor="#fff" stopOpacity=".8"/>
                <stop offset=".2" stopColor="currentColor"/><stop offset=".78" stopColor="#24150a" stopOpacity=".7"/>
                <stop offset=".94" stopColor="currentColor"/><stop offset="1" stopColor="#fff"/>
            </linearGradient>
        </defs>
        <ellipse cx="180" cy="298" rx="134" ry="12" fill="#000" opacity=".16"/>
        {type === 'fragrance' ? <g stroke="currentColor">
            <circle cx="180" cy="166" r="146" fill="none" opacity=".5"/>
            <rect x="136" y="37" width="88" height="47" rx="4" fill={glass}/>
            <rect x="157" y="84" width="46" height="24" fill={glass}/>
            <rect x="90" y="106" width="180" height="190" rx="18" fill={glass}/>
            <rect x="101" y="116" width="158" height="168" rx="12" fill="#211811" opacity=".45"/>
            <rect x="115" y="155" width="130" height="84" fill="#f8f0df"/>
            <path d="M145 191H215 M161 201H199 M175 214H185" stroke="#32241d" strokeWidth="3"/>
        </g> : type === 'blocks' ? <g>
            <rect x="40" y="180" width="116" height="116" rx="12" fill="#ff7459"/>
            <circle cx="97" cy="238" r="28" fill="#ffe796"/>
            <path d="M168 296V217a75 75 0 0 1 150 0V296h-48v-79a27 27 0 0 0-54 0v79Z" fill="#7561e7"/>
            <path d="M25 168 100 60l73 108Z" fill="#26ad87"/>
            <circle cx="234" cy="82" r="52" fill="currentColor"/>
        </g> : type === 'coffee' ? <g>
            <circle cx="180" cy="169" r="141" fill="currentColor" opacity=".25"/>
            <ellipse cx="178" cy="266" rx="145" ry="29" fill="#d8b28c"/>
            <circle cx="269" cy="184" r="42" fill="none" stroke="#fbebd7" strokeWidth="20"/>
            <path d="M66 133H265Q260 272 166 272T66 133" fill="#fff0da"/>
            <ellipse cx="165" cy="134" rx="99" ry="32" fill="#532916" stroke="#fff0da" strokeWidth="9"/>
            <path d="M151 89Q125 70 153 43M182 86Q156 67 184 35" stroke="currentColor" strokeWidth="6" fill="none"/>
        </g> : type === 'audio' ? <g fill={glass} stroke="currentColor">
            <path d="M65 210V160a115 115 0 0 1 230 0v50" fill="none" strokeWidth="25"/>
            {[52,226].map(x => <rect key={x} x={x} y="157" width="82" height="130" rx="38"/>)}
        </g> : <g fill="none" stroke="currentColor" strokeWidth="3">
            {Array.from({ length: 28 }, (_, i) => <ellipse key={i} cx="180" cy="167" rx="145" ry="64" transform={'rotate(' + i * 5 + ' 180 167)'}/>)}
        </g>}
    </svg>;
}

export default function DesignHero({ design, title, subtitle, image, action }) {
    return <div className="ds-frame">
        <section className="ds-hero">
            <div className="ds-copy">{title}{subtitle}{action}</div>
            {image ? <img className="ds-art" src={image} alt=""/> : <Artwork type={design.artwork}/>}
        </section>
    </div>;
}
