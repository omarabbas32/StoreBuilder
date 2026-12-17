import { designFor, directions, middleSections } from './design.js';
import { approvedProducts } from './catalog.js';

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
    const design = designFor(brand);
    const sections = middleSections(brand, page);
    const catalog = approvedProducts(page);
    if ([name, page.title, page.subtitle, page.collection, page.story].some(value => /[<>]/.test(value))) {
        throw new Error('Use plain text without angle brackets for store content.');
    }
    return {
        name: name.trim(), slug, description: page.subtitle, tagline: page.title,
        contact_email: email,
        ...(catalog.length && { catalog }),
        settings: {
            ...(page.currency && { currency: page.currency }),
            primaryColor: color,
            design,
            colorPalette: [color, accent, '#ffffff'],
            typography: { fontFamily: 'Arial', headingFontFamily: directions[design.direction].heading },
            components: ['navbar', 'hero', ...sections, 'footer'].map(type => ({ id: type, type, name: type })),
            componentContent: {
                ...(sections.includes('highlight') && { highlight: { description: page.story } }),
                hero: { title: page.title, subtitle: page.subtitle, image: page.image || '', useGradient: !page.image,
                    gradientStart: color, gradientEnd: accent, gradientAngle: '125deg' },
                'product-grid': { title: page.collection }
            }
        }
    };
}
