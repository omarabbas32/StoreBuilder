// Only known photo IDs are resolved. Model output never becomes an arbitrary URL.
const photos = {
    dripper: '1442512595331-e89e73853f31',
    beans: '1447933601403-0c6688de566e',
    latte: '1495474472287-4d71bcdd2085',
    espresso: '1510707577719-ae7c14805e3a',
    perfume: '1541643600914-78b084683601',
    cologne: '1523293182086-7651a899d37f',
    rose: '1594035910387-fea47794261f',
    serum: '1608571423902-eed4a5ad8108',
    toys: '1515488042361-ee00e0ddd4e4',
    train: '1596461404969-9ae70f2830c1',
    bricks: '1587654780291-39c9404d746b',
    headphones: '1505740420928-5e560c06d30e',
    silver: '1583394838336-acd977736f90',
    studio: '1546435770-a3e426bf472b',
    vintage: '1484704849700-f032a568e944',
    hoodie: '1556821840-3a63f95609a7',
    tshirt: '1521572163474-6864f9cf17ab',
    jeans: '1542272604-787c3835535d',
    jacket: '1551537482-f2075a1d41f2',
    fashion: '1529139574466-a303027c1d8b',
    vase: '1490312278390-ab64016e0aa9',
    plates: '1578749556568-bc2c40e68b61',
    ceramics: '1610701596007-11502861dcfa',
    sneakers: '1600185365926-3a2ce3cdb9eb',
    trainers: '1542291026-7eec264c27ff',
    watch: '1523275335684-37898b6baf30',
    bottle: '1602143407151-7111542de6e8',
    skincare: '1556228578-8c89e6adf883',
    pearls: '1515562141207-7a88fb7ce338',
};

export function photoUrl(key, width = 800) {
    return Object.hasOwn(photos, key)
        ? 'https://images.unsplash.com/photo-' + photos[key] + '?auto=format&fit=crop&w=' + width + '&q=82'
        : '';
}

const samples = {
    coffee: ['EGP', 'latte', [
        ['beans', 'Beans', 420, 'A bright, floral roast for a slow morning pour-over.'],
        ['dripper', 'Equipment', 650, 'A countertop pour-over brewer for a single cup.'],
        ['espresso', 'Beans', 350, 'Our espresso blend with a smooth cocoa finish.']
    ]],
    fragrance: ['EUR', 'rose', [
        ['cologne', 'Perfume', 95, 'A deep evening scent with cedar and black pepper.'],
        ['perfume', 'Perfume', 85, 'Soft iris layered with citrus and powdery musk.'],
        ['rose', 'Perfume', 105, 'Warm amber and rose with a smoky finish.']
    ]],
    blocks: ['USD', 'toys', [
        ['bricks', 'Building sets', 28, 'Bright pieces for open-ended construction.'],
        ['train', 'Play sets', 39, 'Build a little town around a wooden train.'],
        ['toys', 'Play sets', 24, 'Match shapes and colors through hands-on play.']
    ]],
    audio: ['USD', 'vintage', [
        ['studio', 'Headphones', 125, 'Closed-back headphones for recording sessions.'],
        ['silver', 'Headphones', 179, 'Lightweight headphones for focused listening.'],
        ['headphones', 'Headphones', 219, 'Over-ear headphones for long mixing sessions.']
    ]]
};

export function preparePage(page, sampleKey) {
    const [currency, heroPhoto, items] = samples[sampleKey] || [];
    const products = page.products || items?.map(([photo, category, price, description], index) => ({
        name: page.ideas[index], category, price, description, photo
    }));
    if (!products) return page;
    return {
        ...page, currency: page.currency || currency,
        image: photoUrl(page.heroPhoto || heroPhoto, 1400),
        products: products.map(({ photo, ...item }) => ({ ...item, image: photoUrl(photo), stock: 10, include: true }))
    };
}

export function approvedProducts(page) {
    if (!page.approved) return [];
    return page.products.filter(item => item.include).map(item => ({
        name: item.name.trim(), description: item.description.trim(), category: item.category.trim(),
        price: Number(item.price), stock: Number(item.stock), ...(item.image && { image: item.image })
    }));
}
