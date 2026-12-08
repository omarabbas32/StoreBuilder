import { ShoppingBag } from 'lucide-react';
import './StorelyBrand.css';

export default function StorelyBrand() {
    return (
        <span className="storely-brand">
            <span className="storely-brand-mark"><ShoppingBag size={20} strokeWidth={2.2} aria-hidden="true" /></span>
            storely<span className="storely-brand-dot">.</span>
        </span>
    );
}
