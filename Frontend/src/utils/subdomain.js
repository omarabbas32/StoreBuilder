export const getSubdomain = (
    hostname = window.location.hostname,
    baseDomain = import.meta.env?.VITE_APP_DOMAIN
) => {
    hostname = hostname.toLowerCase().replace(/\.$/, '');
    if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(hostname) || hostname.includes(':')) return null;

    const parts = hostname.split('.');
    // A DuckDNS allocation is the application domain, not a store slug.
    const defaultBase = hostname.endsWith('.localhost') || hostname === 'localhost'
        ? 'localhost'
        : hostname.endsWith('.duckdns.org')
            ? parts.slice(-3).join('.')
            : parts.slice(-2).join('.');

    let base;
    try {
        const configured = baseDomain?.trim() || defaultBase;
        base = new URL(configured.includes('://') ? configured : `https://${configured}`)
            .hostname.toLowerCase().replace(/\.$/, '');
    } catch {
        return null;
    }

    if (hostname === base || !hostname.endsWith(`.${base}`)) return null;
    const subdomain = hostname.slice(0, -(base.length + 1));
    if (subdomain.includes('.') || ['www', 'api', 'admin', 'app'].includes(subdomain)) return null;
    return subdomain || null;
};
