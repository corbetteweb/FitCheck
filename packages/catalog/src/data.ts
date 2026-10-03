import type { Brand, BrandSpecialty, GarmentCategory, Maker, Product, Retailer, RetailerType, StoreLocation } from './types.ts';

// Seed catalog. The API serves this as its initial source of truth and the app bundles it
// as the offline/demo fallback, so keep entries canonical: one record per real brand or
// retailer, with common spellings and abbreviations recorded as aliases.

const EYEWEAR: GarmentCategory[] = ['Accessory'];
const FOOTWEAR: GarmentCategory[] = ['Shoes'];
const APPAREL: GarmentCategory[] = ['Top', 'Bottom', 'Dress', 'Outerwear'];
const MENSWEAR: GarmentCategory[] = ['Top', 'Bottom', 'Outerwear'];

function brand(slug: string, name: string, aliases: string[], categories: GarmentCategory[], specialties: BrandSpecialty[]): Brand {
  return { id: `brand-${slug}`, name, slug, aliases, categories, specialties, status: 'verified' };
}

export const brands: Brand[] = [
  // Eyewear
  brand('jacques-marie-mage', 'Jacques Marie Mage', ['JMM', 'Jacques Marie', 'Jacques-Marie Mage'], EYEWEAR, ['eyewear']),
  brand('ic-berlin', 'ic! berlin', ['ic berlin', 'icberlin', 'I See Berlin'], EYEWEAR, ['eyewear']),
  brand('face-a-face', 'FACE A FACE', ['Face à Face', 'Face a Face', 'FaceAFace'], EYEWEAR, ['eyewear']),
  brand('oliver-peoples', 'Oliver Peoples', ['Oliver People'], EYEWEAR, ['eyewear']),
  brand('garrett-leight', 'Garrett Leight', ['GLCO', 'Garrett Leight California Optical'], EYEWEAR, ['eyewear']),
  brand('moscot', 'MOSCOT', ['Moscot'], EYEWEAR, ['eyewear']),
  brand('ray-ban', 'Ray-Ban', ['Rayban', 'Ray Ban', 'Raybans'], EYEWEAR, ['eyewear']),
  brand('persol', 'Persol', [], EYEWEAR, ['eyewear']),
  brand('mykita', 'MYKITA', ['Mykita'], EYEWEAR, ['eyewear']),
  brand('lindberg', 'LINDBERG', ['Lindberg'], EYEWEAR, ['eyewear']),
  brand('cutler-and-gross', 'Cutler and Gross', ['Cutler & Gross', 'Cutler Gross'], EYEWEAR, ['eyewear']),
  brand('gentle-monster', 'Gentle Monster', [], EYEWEAR, ['eyewear']),
  brand('dita', 'DITA', ['Dita Eyewear'], EYEWEAR, ['eyewear']),
  brand('warby-parker', 'Warby Parker', ['Warby'], EYEWEAR, ['eyewear']),

  // Apparel
  brand('john-varvatos', 'John Varvatos', ['Varvatos', 'JV', 'John Varvatos Star USA'], MENSWEAR, ['apparel', 'leather']),
  brand('rudsak', 'RUDSAK', ['Rudsak', 'Rudsack'], ['Outerwear', 'Accessory'], ['outerwear', 'leather']),
  brand('allsaints', 'AllSaints', ['All Saints', 'Allsaint'], APPAREL, ['apparel', 'leather']),
  brand('zara', 'Zara', [], APPAREL, ['apparel']),
  brand('uniqlo', 'UNIQLO', ['Uniqlo'], APPAREL, ['apparel']),
  brand('hm', 'H&M', ['H and M', 'HM', 'Hennes & Mauritz'], APPAREL, ['apparel']),
  brand('cos', 'COS', ['Collection of Style'], APPAREL, ['apparel']),
  brand('acne-studios', 'Acne Studios', ['Acne'], APPAREL, ['apparel', 'denim']),
  brand('apc', 'A.P.C.', ['APC', 'Atelier de Production et de Création'], APPAREL, ['apparel', 'denim']),
  brand('everlane', 'Everlane', [], APPAREL, ['apparel']),
  brand('j-crew', 'J.Crew', ['J Crew', 'JCrew'], APPAREL, ['apparel']),
  brand('banana-republic', 'Banana Republic', ['BR'], APPAREL, ['apparel']),
  brand('ralph-lauren', 'Ralph Lauren', ['Polo Ralph Lauren', 'Polo', 'RL'], APPAREL, ['apparel']),
  brand('theory', 'Theory', [], APPAREL, ['apparel']),
  brand('vince', 'Vince', [], APPAREL, ['apparel']),
  brand('patagonia', 'Patagonia', ['Patagucci'], ['Top', 'Bottom', 'Outerwear'], ['outerwear', 'activewear']),
  brand('the-north-face', 'The North Face', ['North Face', 'TNF'], ['Top', 'Bottom', 'Outerwear'], ['outerwear', 'activewear']),
  brand('canada-goose', 'Canada Goose', [], ['Outerwear'], ['outerwear']),
  brand('barbour', 'Barbour', [], ['Outerwear', 'Top'], ['outerwear']),
  brand('burberry', 'Burberry', [], APPAREL, ['apparel', 'outerwear']),
  brand('gucci', 'Gucci', [], [...APPAREL, 'Shoes', 'Accessory'], ['apparel', 'leather', 'accessories']),
  brand('prada', 'Prada', [], [...APPAREL, 'Shoes', 'Accessory'], ['apparel', 'leather', 'accessories']),
  brand('saint-laurent', 'Saint Laurent', ['YSL', 'Yves Saint Laurent'], [...APPAREL, 'Shoes', 'Accessory'], ['apparel', 'leather']),
  brand('comme-des-garcons', 'Comme des Garçons', ['Comme des Garcons', 'CDG', 'Comme'], APPAREL, ['apparel']),
  brand('issey-miyake', 'Issey Miyake', ['Pleats Please', 'Homme Plissé'], APPAREL, ['apparel']),
  brand('yohji-yamamoto', 'Yohji Yamamoto', ['Yohji', 'Y-3'], APPAREL, ['apparel']),
  brand('rick-owens', 'Rick Owens', ['DRKSHDW'], [...APPAREL, 'Shoes'], ['apparel', 'leather']),
  brand('carhartt-wip', 'Carhartt WIP', ['Carhartt', 'Carhart'], MENSWEAR, ['apparel', 'outerwear']),
  brand('lululemon', 'lululemon', ['Lululemon', 'Lulu'], ['Top', 'Bottom', 'Outerwear'], ['activewear']),

  // Denim
  brand('levis', "Levi's", ['Levis', 'Levi Strauss', 'Levi Strauss & Co.'], MENSWEAR, ['denim', 'apparel']),
  brand('wrangler', 'Wrangler', [], ['Bottom', 'Top', 'Outerwear'], ['denim']),
  brand('nudie-jeans', 'Nudie Jeans', ['Nudie'], ['Bottom', 'Top'], ['denim']),
  brand('ag-jeans', 'AG Jeans', ['AG', 'Adriano Goldschmied'], ['Bottom'], ['denim']),

  // Footwear
  brand('feit', 'FEIT', ['Feit'], FOOTWEAR, ['footwear', 'leather']),
  brand('koio', 'KOIO', ['Koio'], FOOTWEAR, ['footwear', 'leather']),
  brand('ferragamo', 'Ferragamo', ['Salvatore Ferragamo', 'Feragamo'], ['Shoes', 'Accessory', 'Top', 'Outerwear'], ['footwear', 'leather', 'accessories']),
  brand('nike', 'Nike', [], ['Shoes', 'Top', 'Bottom', 'Outerwear'], ['footwear', 'activewear']),
  brand('adidas', 'adidas', ['Adidas', 'adidas Originals'], ['Shoes', 'Top', 'Bottom', 'Outerwear'], ['footwear', 'activewear']),
  brand('new-balance', 'New Balance', ['NB'], ['Shoes', 'Top', 'Bottom'], ['footwear', 'activewear']),
  brand('converse', 'Converse', [], FOOTWEAR, ['footwear']),
  brand('vans', 'Vans', [], FOOTWEAR, ['footwear']),
  brand('dr-martens', 'Dr. Martens', ['Doc Martens', 'Docs', 'DMs', 'Dr Martens'], FOOTWEAR, ['footwear', 'leather']),
  brand('allbirds', 'Allbirds', [], FOOTWEAR, ['footwear']),
  brand('common-projects', 'Common Projects', ['CP'], FOOTWEAR, ['footwear', 'leather']),
  brand('churchs', "Church's", ['Churchs', 'Church'], FOOTWEAR, ['footwear', 'leather']),
  brand('red-wing', 'Red Wing Shoes', ['Red Wing', 'Red Wing Heritage'], FOOTWEAR, ['footwear', 'leather']),
  brand('clarks', 'Clarks', [], FOOTWEAR, ['footwear']),
  brand('birkenstock', 'Birkenstock', ['Birks'], FOOTWEAR, ['footwear']),
  brand('golden-goose', 'Golden Goose', ['GGDB', 'Golden Goose Deluxe Brand'], FOOTWEAR, ['footwear']),
  brand('veja', 'VEJA', ['Veja'], FOOTWEAR, ['footwear']),
  brand('blundstone', 'Blundstone', ['Blunnies'], FOOTWEAR, ['footwear', 'leather']),
  brand('allen-edmonds', 'Allen Edmonds', [], FOOTWEAR, ['footwear', 'leather']),

  // Accessories and leather goods
  brand('hermes', 'Hermès', ['Hermes'], ['Accessory', 'Shoes', 'Top', 'Outerwear'], ['leather', 'accessories']),
  brand('bottega-veneta', 'Bottega Veneta', ['Bottega', 'BV'], ['Accessory', 'Shoes'], ['leather', 'accessories']),
  brand('coach', 'Coach', [], ['Accessory', 'Outerwear', 'Shoes'], ['leather', 'accessories']),
  brand('mulberry', 'Mulberry', [], ['Accessory'], ['leather', 'accessories']),
];

export const makers: Maker[] = [
  { id: 'maker-independent', name: 'Independent / handmade', slug: 'independent-handmade', aliases: ['Handmade', 'Independent maker'], categories: [], specialties: [], status: 'verified' },
];

function retailer(slug: string, name: string, aliases: string[], types: RetailerType[], brandSlugs: string[] = []): Retailer {
  return { id: `retailer-${slug}`, name, slug, aliases, types, brandIds: brandSlugs.map((brandSlug) => `brand-${brandSlug}`), status: 'verified' };
}

export const retailers: Retailer[] = [
  retailer('nordstrom', 'Nordstrom', ['Nordstrom Rack'], ['department_store', 'online'], ['nike', 'adidas', 'levis', 'allsaints', 'ferragamo', 'new-balance', 'ray-ban', 'vince', 'theory', 'john-varvatos', 'oliver-peoples']),
  retailer('macys', "Macy's", ['Macys'], ['department_store', 'online'], ['levis', 'nike', 'adidas', 'ralph-lauren', 'coach', 'clarks']),
  retailer('target', 'Target', [], ['mass_market', 'online']),
  retailer('saks', 'Saks Fifth Avenue', ['Saks', 'Saks Off 5th'], ['department_store', 'online'], ['ferragamo', 'gucci', 'prada', 'saint-laurent', 'golden-goose', 'common-projects']),
  retailer('neiman-marcus', 'Neiman Marcus', ['Neimans', 'NM'], ['department_store', 'online'], ['ferragamo', 'gucci', 'prada', 'saint-laurent', 'golden-goose']),
  retailer('bloomingdales', "Bloomingdale's", ['Bloomingdales', 'Bloomies'], ['department_store', 'online'], ['theory', 'vince', 'allsaints', 'ferragamo']),
  retailer('holt-renfrew', 'Holt Renfrew', ['Holts'], ['department_store', 'online'], ['canada-goose', 'acne-studios', 'saint-laurent']),
  retailer('simons', 'Simons', ['La Maison Simons'], ['department_store', 'online']),
  retailer('selfridges', 'Selfridges', ['Selfridges & Co'], ['department_store', 'online']),
  retailer('dover-street-market', 'Dover Street Market', ['DSM'], ['boutique'], ['comme-des-garcons', 'rick-owens']),
  retailer('ssense', 'SSENSE', ['Ssense'], ['online'], ['acne-studios', 'apc', 'comme-des-garcons', 'rick-owens', 'common-projects']),
  retailer('mr-porter', 'MR PORTER', ['Mr Porter', 'Mister Porter'], ['online'], ['common-projects', 'oliver-peoples', 'acne-studios']),
  retailer('net-a-porter', 'NET-A-PORTER', ['Net a Porter', 'NAP'], ['online']),
  retailer('farfetch', 'FARFETCH', ['Farfetch'], ['online']),
  retailer('end-clothing', 'END.', ['END Clothing', 'End'], ['online'], ['carhartt-wip', 'new-balance', 'nike', 'adidas']),
  retailer('lenscrafters', 'LensCrafters', ['Lens Crafters'], ['optical'], ['ray-ban', 'persol', 'oliver-peoples']),
  retailer('warby-parker-stores', 'Warby Parker', ['Warby'], ['optical', 'brand_store', 'online'], ['warby-parker']),
  retailer('john-varvatos-stores', 'John Varvatos', ['Varvatos'], ['brand_store', 'online'], ['john-varvatos']),
  retailer('rudsak-stores', 'RUDSAK', ['Rudsak'], ['brand_store', 'online'], ['rudsak']),
  retailer('thredup', 'ThredUp', ['thredUP'], ['resale', 'online']),
  retailer('poshmark', 'Poshmark', [], ['resale', 'online']),
  retailer('the-realreal', 'The RealReal', ['RealReal', 'TRR'], ['resale', 'online']),
  retailer('depop', 'Depop', [], ['resale', 'online']),
  retailer('grailed', 'Grailed', [], ['resale', 'online']),
  retailer('vestiaire-collective', 'Vestiaire Collective', ['Vestiaire'], ['resale', 'online']),
  retailer('ebay', 'eBay', ['Ebay'], ['resale', 'online']),
  retailer('goodwill', 'Goodwill', [], ['resale']),
];

function online(retailerSlug: string, name: string, aliases: string[], countryCode?: string): StoreLocation {
  return { id: `store-${retailerSlug}-online`, retailerId: `retailer-${retailerSlug}`, name, type: 'online', countryCode, aliases, status: 'verified' };
}

function physical(id: string, retailerSlug: string, name: string, city: string, region: string, countryCode: string, aliases: string[] = []): StoreLocation {
  return { id: `store-${id}`, retailerId: `retailer-${retailerSlug}`, name, type: 'physical', city, region, countryCode, aliases, status: 'verified' };
}

export const storeLocations: StoreLocation[] = [
  online('nordstrom', 'Nordstrom.com', ['Nordstrom online'], 'US'),
  online('macys', 'Macys.com', ["Macy's online"], 'US'),
  online('target', 'Target.com', ['Target online'], 'US'),
  online('saks', 'Saks.com', ['Saks online'], 'US'),
  online('neiman-marcus', 'NeimanMarcus.com', ['Neiman Marcus online'], 'US'),
  online('bloomingdales', 'Bloomingdales.com', ["Bloomingdale's online"], 'US'),
  online('holt-renfrew', 'HoltRenfrew.com', ['Holt Renfrew online'], 'CA'),
  online('simons', 'Simons.ca', ['Simons online'], 'CA'),
  online('selfridges', 'Selfridges.com', ['Selfridges online'], 'GB'),
  online('ssense', 'SSENSE.com', ['SSENSE online']),
  online('mr-porter', 'MRPORTER.com', ['Mr Porter online']),
  online('net-a-porter', 'NET-A-PORTER.com', ['Net a Porter online']),
  online('farfetch', 'FARFETCH.com', ['Farfetch online']),
  online('end-clothing', 'endclothing.com', ['END online']),
  online('warby-parker-stores', 'WarbyParker.com', ['Warby Parker online'], 'US'),
  online('john-varvatos-stores', 'JohnVarvatos.com', ['John Varvatos online'], 'US'),
  online('rudsak-stores', 'Rudsak.com', ['RUDSAK online'], 'CA'),
  online('thredup', 'ThredUp', ['thredUP online'], 'US'),
  online('poshmark', 'Poshmark', ['Poshmark marketplace'], 'US'),
  online('the-realreal', 'TheRealReal.com', ['RealReal online']),
  online('depop', 'Depop', ['Depop marketplace']),
  online('grailed', 'Grailed', ['Grailed marketplace']),
  online('vestiaire-collective', 'Vestiaire Collective', ['Vestiaire online']),
  online('ebay', 'eBay', ['eBay marketplace']),
  physical('nordstrom-seattle', 'nordstrom', 'Nordstrom Downtown Seattle', 'Seattle', 'WA', 'US', ['Nordstrom flagship']),
  physical('nordstrom-nyc', 'nordstrom', 'Nordstrom NYC Flagship', 'New York', 'NY', 'US', ['Nordstrom 57th Street']),
  physical('macys-herald-square', 'macys', "Macy's Herald Square", 'New York', 'NY', 'US', ['Macys 34th Street']),
  physical('saks-nyc', 'saks', 'Saks Fifth Avenue New York', 'New York', 'NY', 'US', ['Saks flagship']),
  physical('bloomingdales-59th', 'bloomingdales', "Bloomingdale's 59th Street", 'New York', 'NY', 'US', ['Bloomingdales flagship']),
  physical('dsm-new-york', 'dover-street-market', 'Dover Street Market New York', 'New York', 'NY', 'US', ['DSMNY']),
  physical('dsm-london', 'dover-street-market', 'Dover Street Market London', 'London', 'England', 'GB', ['DSML']),
  physical('dsm-los-angeles', 'dover-street-market', 'Dover Street Market Los Angeles', 'Los Angeles', 'CA', 'US', ['DSMLA']),
  physical('selfridges-london', 'selfridges', 'Selfridges London', 'London', 'England', 'GB', ['Selfridges Oxford Street']),
  physical('holt-renfrew-toronto', 'holt-renfrew', 'Holt Renfrew Bloor Street', 'Toronto', 'ON', 'CA', ['Holts Toronto']),
  physical('holt-renfrew-montreal', 'holt-renfrew', 'Holt Renfrew Ogilvy', 'Montréal', 'QC', 'CA', ['Holts Montreal']),
  physical('simons-montreal', 'simons', 'Simons Montréal Centre-Ville', 'Montréal', 'QC', 'CA', ['Simons Montreal']),
];

export const products: Product[] = [
  { id: 'product-levis-501', name: '501 Original Fit Jeans', aliases: ['501 jeans', "Levi's 501", '501'], brandId: 'brand-levis', category: 'Bottom', status: 'verified' },
  { id: 'product-levis-trucker', name: 'Trucker Jacket', aliases: ['Denim jacket', "Levi's Trucker"], brandId: 'brand-levis', category: 'Outerwear', status: 'verified' },
  { id: 'product-nike-af1', name: 'Air Force 1', aliases: ['AF1', 'Air Force One'], brandId: 'brand-nike', category: 'Shoes', status: 'verified' },
  { id: 'product-nike-air-max-90', name: 'Air Max 90', aliases: ['AM90'], brandId: 'brand-nike', category: 'Shoes', status: 'verified' },
  { id: 'product-adidas-samba', name: 'Samba OG', aliases: ['Samba'], brandId: 'brand-adidas', category: 'Shoes', status: 'verified' },
  { id: 'product-adidas-gazelle', name: 'Gazelle', aliases: [], brandId: 'brand-adidas', category: 'Shoes', status: 'verified' },
  { id: 'product-new-balance-990', name: '990', aliases: ['990v6', '990v5', 'NB 990'], brandId: 'brand-new-balance', category: 'Shoes', status: 'verified' },
  { id: 'product-converse-chuck-taylor', name: 'Chuck Taylor All Star', aliases: ['Chucks', 'All Star', 'Chuck 70'], brandId: 'brand-converse', category: 'Shoes', status: 'verified' },
  { id: 'product-vans-old-skool', name: 'Old Skool', aliases: ['Old School'], brandId: 'brand-vans', category: 'Shoes', status: 'verified' },
  { id: 'product-dr-martens-1460', name: '1460 Boot', aliases: ['1460', '8-eye boot'], brandId: 'brand-dr-martens', category: 'Shoes', status: 'verified' },
  { id: 'product-red-wing-iron-ranger', name: 'Iron Ranger', aliases: [], brandId: 'brand-red-wing', category: 'Shoes', status: 'verified' },
  { id: 'product-common-projects-achilles', name: 'Achilles Low', aliases: ['Achilles'], brandId: 'brand-common-projects', category: 'Shoes', status: 'verified' },
  { id: 'product-birkenstock-arizona', name: 'Arizona', aliases: [], brandId: 'brand-birkenstock', category: 'Shoes', status: 'verified' },
  { id: 'product-blundstone-500', name: '500 Chelsea Boot', aliases: ['500', 'Original Chelsea'], brandId: 'brand-blundstone', category: 'Shoes', status: 'verified' },
  { id: 'product-ray-ban-wayfarer', name: 'Wayfarer', aliases: ['RB2140', 'Original Wayfarer'], brandId: 'brand-ray-ban', category: 'Accessory', status: 'verified' },
  { id: 'product-ray-ban-aviator', name: 'Aviator', aliases: ['RB3025', 'Aviator Classic'], brandId: 'brand-ray-ban', category: 'Accessory', status: 'verified' },
  { id: 'product-oliver-peoples-gregory-peck', name: 'Gregory Peck', aliases: [], brandId: 'brand-oliver-peoples', category: 'Accessory', status: 'verified' },
  { id: 'product-moscot-lemtosh', name: 'Lemtosh', aliases: [], brandId: 'brand-moscot', category: 'Accessory', status: 'verified' },
  { id: 'product-persol-714', name: '714 Folding', aliases: ['714', 'Steve McQueen'], brandId: 'brand-persol', category: 'Accessory', status: 'verified' },
  { id: 'product-barbour-bedale', name: 'Bedale Wax Jacket', aliases: ['Bedale'], brandId: 'brand-barbour', category: 'Outerwear', status: 'verified' },
  { id: 'product-barbour-beaufort', name: 'Beaufort Wax Jacket', aliases: ['Beaufort'], brandId: 'brand-barbour', category: 'Outerwear', status: 'verified' },
  { id: 'product-canada-goose-expedition', name: 'Expedition Parka', aliases: ['Expedition'], brandId: 'brand-canada-goose', category: 'Outerwear', status: 'verified' },
  { id: 'product-patagonia-better-sweater', name: 'Better Sweater', aliases: ['Better Sweater Fleece'], brandId: 'brand-patagonia', category: 'Outerwear', status: 'verified' },
  { id: 'product-tnf-nuptse', name: '1996 Retro Nuptse Jacket', aliases: ['Nuptse', 'Nuptse puffer'], brandId: 'brand-the-north-face', category: 'Outerwear', status: 'verified' },
  { id: 'product-carhartt-detroit', name: 'Detroit Jacket', aliases: ['Detroit'], brandId: 'brand-carhartt-wip', category: 'Outerwear', status: 'verified' },
];
