import { formatMoney } from '../utils/formatMoney';
import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ShoppingBag, CreditCard, ChevronLeft, CheckCircle, ShieldCheck, Truck, RotateCcw } from 'lucide-react';
import useCartStore from '../store/cartStore';
import useAuthStore from '../store/authStore';
import orderService from '../services/orderService';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import storeService from '../services/storeService';
import { useStorePath } from '../hooks/useStorePath';
import { getSubdomain } from '../utils/subdomain';
import './Checkout.css';

const Checkout = () => {
    const navigate = useNavigate();
    const { slug } = useParams();
    const { items, getTotal, clearCart } = useCartStore();
    const storePath = useStorePath();
    const [loading, setLoading] = useState(false);
    const [orderComplete, setOrderComplete] = useState(false);
    const [orderResult, setOrderResult] = useState(null);
    const [store, setStore] = useState(null);
    const { user, clearAuth } = useAuthStore();

    const [formData, setFormData] = useState({
        customer_name: '',
        customer_email: '',
        customer_phone: '',
        shipping_address: '',
        notes: ''
    });

    useEffect(() => {
        if (items.length === 0 && !orderComplete) {
            navigate(storePath || '/'); // Back to store
        }
    }, [items, orderComplete]);

    useEffect(() => {
        const subdomain = getSubdomain();
        const activeSlug = slug || subdomain;

        if (activeSlug && !['checkout', 'demo', 'cart'].includes(activeSlug)) {
            loadStoreBySlugOrId(activeSlug);
        } else if (items.length > 0 && !store) {
            // Fallback: If no slug/subdomain, try to resolve store from the first item
            const firstItem = items[0];
            const possibleStoreId = firstItem.storeId || firstItem.store_id || (firstItem.store?.id || firstItem.store?._id);
            if (possibleStoreId) {
                loadStoreById(possibleStoreId);
            }
        }
    }, [slug, items, store]);

    const loadStoreBySlugOrId = async (slugOrId) => {
        const result = await storeService.getStoreBySlugOrId(slugOrId);
        if (result.success) {
            setStore(result.data);
        }
    };

    const loadStoreById = async (id) => {
        const result = await storeService.getStoreById(id);
        if (result.success) {
            setStore(result.data);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (items.length === 0) {
            alert('Your cart is empty');
            return;
        }

        // Role check: Only customers or guests can place orders
        if (user && user.role !== 'customer') {
            alert('Only customers can place orders. Please logout and login as a customer.');

            // Log out the non-customer user so they can sign in as a customer
            clearAuth();

            // Redirect to login - prioritizing the store-specific login if available
            const loginPath = store?.slug ? `/${store.slug}/login` : '/login';
            navigate(loginPath);
            return;
        }

        setLoading(true);

        // Resolve store_id with exhaustive multi-layered fallback
        // PRIORITIZE items if we are on global /checkout
        const firstItem = items[0] || {};
        const storeFromItem = firstItem.storeId ||
            firstItem.store_id ||
            firstItem.storeID ||
            firstItem.store_ID ||
            (firstItem.store ? (firstItem.store.id || firstItem.store._id) : null);

        const storeFromState = store?.id || store?._id;
        const storeFromSubdomain = getSubdomain(); // If currently on a subdomain

        let store_id = storeFromItem || storeFromState;

        // If still no store_id and we have a subdomain, we can try to find store by subdomain
        // But store_id should ideally be a UUID.
        // If storeFromState is populated, it's already the best source.

        console.log('[CHECKOUT_DEBUG_DEEP]', {
            slug,
            subdomain: storeFromSubdomain,
            storeFromState,
            storeFromItem,
            resolvedId: store_id,
            firstItemKeys: Object.keys(firstItem),
            firstItemSample: firstItem
        });

        const orderData = {
            store_id: store_id,
            total_amount: getTotal(),
            ...formData
        };

        console.log('[CHECKOUT_SUBMIT_DEEP]', {
            orderData,
            itemsCount: items.length,
            itemsSamples: items.map(i => ({ id: i.id || i._id, storeId: i.storeId || i.store_id })),
            resolvedStoreId: store_id
        });

        if (!store_id) {
            alert('Error: Store ID could not be identified. Please try returning to the store and adding items again.');
            setLoading(false);
            return;
        }

        const result = await orderService.createOrder(orderData, items);
        console.log('[CHECKOUT_RESULT]', result);

        if (result.success) {
            setOrderResult(result.data);
            setOrderComplete(true);
            clearCart();

            // Navigate to success page - the orderComplete=true prevents the empty cart redirect
            const successPath = storePath ? `${storePath}/order-success` : '/order-success';
            navigate(`${successPath}?orderId=${result.data.id}`);
        } else {
            alert('Error: ' + result.error);
        }
        setLoading(false);
    };

    if (orderComplete) {
        return (
            <div className="checkout-page success-view">
                <Card className="success-card">
                    <CheckCircle size={64} className="success-icon" />
                    <h1>Order Placed Successfully!</h1>
                    <p className="text-muted">Thank you for your purchase. Your order ID is: {orderResult?.id}</p>
                    <div className="success-actions">
                        <Button onClick={() => navigate(storePath)}>Continue Shopping</Button>
                    </div>
                </Card>
            </div>
        );
    }

    return (
        <div className="checkout-page">
            <div className="container">
                <button className="back-btn" onClick={() => navigate(-1)}>
                    <ChevronLeft size={20} />
                    Back
                </button>

                <div className="checkout-steps">
                    <div className="step completed">
                        <div className="step-number"><CheckCircle size={14} /></div>
                        <span>Cart</span>
                    </div>
                    <div className="step-line active"></div>
                    <div className="step active">
                        <div className="step-number">2</div>
                        <span>Checkout</span>
                    </div>
                    <div className="step-line"></div>
                    <div className="step">
                        <div className="step-number">3</div>
                        <span>Success</span>
                    </div>
                </div>

                <div className="checkout-grid">
                    <div className="checkout-form-section">
                        <h2>Checkout Details</h2>
                        <Card>
                            <form onSubmit={handleSubmit}>
                                <div className="form-grid">
                                    <Input
                                        label="Full Name"
                                        value={formData.customer_name}
                                        onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                                        required
                                        fullWidth
                                    />
                                    <Input
                                        label="Email Address"
                                        type="email"
                                        value={formData.customer_email}
                                        onChange={(e) => setFormData({ ...formData, customer_email: e.target.value })}
                                        required
                                        fullWidth
                                    />
                                    <Input
                                        label="Phone Number"
                                        value={formData.customer_phone}
                                        onChange={(e) => setFormData({ ...formData, customer_phone: e.target.value })}
                                        required
                                        fullWidth
                                    />
                                    <div className="field-group full-width">
                                        <label className="field-label">Shipping Address</label>
                                        <textarea
                                            value={formData.shipping_address}
                                            onChange={(e) => setFormData({ ...formData, shipping_address: e.target.value })}
                                            className="field-textarea"
                                            required
                                        />
                                    </div>
                                    <div className="field-group full-width">
                                        <label className="field-label">Order Notes (Optional)</label>
                                        <textarea
                                            value={formData.notes}
                                            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                            className="field-textarea"
                                        />
                                    </div>
                                </div>

                                <div className="payment-method-section">
                                    <h3>Payment Method</h3>
                                    <div className="payment-option selected">
                                        <CreditCard size={24} />
                                        <div>
                                            <p className="option-title">Cash on Delivery</p>
                                            <p className="option-desc">Pay when your order arrives</p>
                                        </div>
                                    </div>
                                </div>

                                <Button type="submit" size="lg" fullWidth loading={loading}>
                                    Place Order ({formatMoney(getTotal(), store?.settings?.currency)})
                                </Button>
                            </form>
                        </Card>
                    </div>

                    <div className="checkout-summary-section">
                        <h2>Order Summary</h2>
                        <Card className="summary-card">
                            <div className="summary-items">
                                {items.map((item) => (
                                    <div key={item.id} className="summary-item">
                                        <div className="item-info">
                                            <p className="item-name">{item.name} x {item.quantity}</p>
                                        </div>
                                        <p className="item-total">{formatMoney(item.price * item.quantity, store?.settings?.currency)}</p>
                                    </div>
                                ))}
                            </div>
                            <div className="summary-totals">
                                <div className="summary-row">
                                    <span>Subtotal</span>
                                    <span>{formatMoney(getTotal(), store?.settings?.currency)}</span>
                                </div>
                                <div className="summary-row">
                                    <span>Shipping</span>
                                    <span>Free</span>
                                </div>
                                <div className="summary-row total">
                                    <span>Total</span>
                                    <span>{formatMoney(getTotal(), store?.settings?.currency)}</span>
                                </div>
                            </div>

                            <div className="trust-badges-checkout">
                                <div className="badge">
                                    <ShieldCheck size={18} />
                                    <span>Verified SSL</span>
                                </div>
                                <div className="badge">
                                    <Truck size={18} />
                                    <span>Insured Shipping</span>
                                </div>
                                <div className="badge">
                                    <RotateCcw size={18} />
                                    <span>Easy Returns</span>
                                </div>
                            </div>
                        </Card>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Checkout;
