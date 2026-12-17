import { useRef, useState } from 'react';
import { X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { approvedProducts } from '../utils/catalog';
import { formatMoney } from '../utils/formatMoney';
import './CatalogReview.css';

export default function CatalogReview({ page, onChange }) {
    const dialog = useRef(null);
    const [edit, setEdit] = useState(page);
    const count = approvedProducts(page).length;
    const selected = edit.products.filter(item => item.include).length;

    function change(index, field, value) {
        setEdit({ ...edit, products: edit.products.map((item, i) => i === index ? { ...item, [field]: value } : item) });
    }

    return <>
        <button className="catalog-open" onClick={() => { setEdit(page); dialog.current.showModal(); }}>
            {count ? 'Review approved products (' + count + ')' : 'Review products (' + page.products.length + ')'}
        </button>
        <p aria-live="polite">{count ? count + ' products will be listed when you create the store.' : 'Only the design will be saved until you approve products.'}</p>
        {createPortal(<dialog ref={dialog} className="catalog-review" aria-labelledby="catalog-title">
            <form onSubmit={event => {
                event.preventDefault();
                onChange({ ...edit, approved: selected > 0 });
                dialog.current.close();
            }}>
                <div className="catalog-heading"><h2 id="catalog-title">Review your catalog</h2>
                    <button type="button" aria-label="Close review" onClick={() => dialog.current.close()}><X/></button>
                </div>
                <p>These are suggested listings. Verify the photos, prices and quantities before approving. Stock starts at 10 for demonstration.</p>
                <label>Currency code · no automatic conversion
                    <input required pattern="[A-Z]{3}" maxLength={3} value={edit.currency}
                        onChange={e => setEdit({ ...edit, currency: e.target.value.toUpperCase() })}/>
                </label>
                <label>Cover photo · clear to use artwork<input type="url" pattern="https://.+" value={edit.image}
                    onChange={e => setEdit({ ...edit, image: e.target.value })}/></label>
                {edit.products.map((item, i) => <fieldset key={i}>
                    <legend><label><input type="checkbox" checked={item.include} onChange={e => change(i, 'include', e.target.checked)}/> Include product {i + 1}</label></legend>
                    <div className="catalog-fields">
                        {item.image.startsWith('https://') && <img alt={item.name} src={item.image} referrerPolicy="no-referrer"/>}
                        {['name', 'category', 'price', 'stock', 'description', 'image'].map(field => {
                            const numeric = field === 'price' || field === 'stock';
                            return <label key={field} className={'catalog-' + field}>
                                {field === 'image' ? 'Photo URL (optional)' : field === 'price' ? 'Price (' + edit.currency + ')' : field}
                                <input value={item[field]} disabled={!item.include} required={field !== 'image'}
                                    type={numeric ? 'number' : field === 'image' ? 'url' : 'text'}
                                    min={field === 'price' ? 0.01 : 0} step={field === 'price' ? 0.01 : 1}
                                    max={field === 'price' ? 9999999.99 : 1000000}
                                    maxLength={{ name: 100, category: 60, description: 400, image: 1000 }[field]}
                                    pattern={field === 'image' ? 'https://.+' : numeric ? undefined : '[^<>]*\\S[^<>]*'}
                                    onChange={e => change(i, field, e.target.value)}/>
                            </label>;
                        })}
                    </div>
                </fieldset>)}
                <button className="catalog-confirm">{selected ? 'Approve ' + selected + ' for store creation' : 'Save design only'}</button>
            </form>
        </dialog>, document.body)}
    </>;
}

export function CatalogCards({ page }) {
    return page.products.map((item, i) => <div key={i} className="catalog-card" style={{ '--card': i }}>
        {item.image && <img key={item.image} src={item.image} alt={item.name} decoding="async" referrerPolicy="no-referrer"
            onLoad={event => event.currentTarget.classList.add('decoded')}
            onError={event => { event.currentTarget.hidden = true; }}/>}
        <small>{!item.include ? 'Excluded' : page.approved ? item.category : 'Preview · ' + item.category}</small>
        {item.name}<span>{formatMoney(item.price, page.currency)}</span>
    </div>);
}
