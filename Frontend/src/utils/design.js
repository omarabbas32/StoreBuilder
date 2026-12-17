export const directions = {
    editorial: { label: 'Editorial', heading: 'Georgia', radius: '0px', gap: '36px' },
    artisan: { label: 'Artisan', heading: 'Palatino Linotype', radius: '14px', gap: '24px' },
    playful: { label: 'Playful', heading: 'Trebuchet MS', radius: '28px', gap: '18px' },
    precision: { label: 'Precision', heading: 'Arial', radius: '5px', gap: '12px' }
};

export function designFor(brand) {
    const direction = Object.hasOwn(directions, brand.direction) ? brand.direction : 'editorial';
    return { direction, artwork: brand.artwork || 'abstract', accent: brand.accent };
}

export function designStyle(design, color, heading) {
    if (!design || !Object.hasOwn(directions, design.direction)) return {};
    const profile = directions[design.direction];
    return {
        '--ds-ink': color, '--ds-accent': design.accent,
        '--ds-heading': heading || profile.heading,
        '--ds-radius': profile.radius, '--ds-space': profile.gap
    };
}

export function middleSections(brand, page) {
    if (!page.story || brand.flow === 'catalog') return ['product-grid'];
    return brand.flow === 'story-first' ? ['highlight', 'product-grid'] : ['product-grid', 'highlight'];
}
