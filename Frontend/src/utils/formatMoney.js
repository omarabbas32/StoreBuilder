export const DEFAULT_CURRENCY = 'USD';

const formatters = new Map();

export function formatMoney(amount, currency) {
    if (amount == null || amount === '' || !Number.isFinite(Number(amount))) return '—';
    const code = typeof currency === 'string' && /^[a-z]{3}$/i.test(currency.trim())
        ? currency.trim().toUpperCase()
        : DEFAULT_CURRENCY;
    if (!formatters.has(code)) {
        formatters.set(code, new Intl.NumberFormat('en-US', { style: 'currency', currency: code }));
    }
    return formatters.get(code).format(Number(amount));
}
