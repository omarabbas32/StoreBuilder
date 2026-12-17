export const draftKey = 'storely:creation:v1';

export function readDraft() {
    try {
        return JSON.parse(sessionStorage.getItem(draftKey)) || {};
    } catch {
        return {};
    }
}

export function afterLogin() {
    const resume = sessionStorage.getItem('storely:resume');
    sessionStorage.removeItem('storely:resume');
    return resume && readDraft().page ? '/create-store' : '/dashboard';
}

export function storePayload({ brand, page, slug }, email) {
    const { name, color, accent } = brand;
    return {
        name: name.trim(), slug, description: page.subtitle, tagline: page.title,
        contact_email: email,
        settings: {
            primaryColor: color,
            components: ['navbar', 'hero', 'product-grid', 'footer'].map(type => ({ id: type, type, name: type })),
            componentContent: {
                hero: { title: page.title, subtitle: page.subtitle, useGradient: true,
                    gradientStart: color, gradientEnd: accent, gradientAngle: '125deg' },
                'product-grid': { title: page.collection }
            }
        }
    };
}
