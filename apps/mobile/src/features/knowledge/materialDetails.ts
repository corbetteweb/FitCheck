/**
 * Where each material comes from and the facts that matter for wearing and caring for it.
 * Iron settings follow the care-label dots: one dot up to 110°C, two dots up to 150°C,
 * three dots up to 200°C. Guidance stays general; the garment's own care label comes first.
 */
export type MaterialFact = { label: string; value: string };
export type MaterialDetails = { origin: string; facts: MaterialFact[] };

export const materialDetails: Record<string, MaterialDetails> = {
  cotton: {
    origin: 'The seed fibre of the cotton plant. The bolls are picked, ginned to separate fibre from seed, then spun into yarn. India, China, the United States and Brazil grow most of the world’s cotton.',
    facts: [
      { label: 'Breathability', value: 'High; it absorbs moisture and feels cool against the skin.' },
      { label: 'Strength', value: 'Good, and stronger wet than dry, so it washes well.' },
      { label: 'Shrinkage', value: 'Can shrink in hot washes and tumble dryers unless it has been pre-shrunk.' },
      { label: 'Ironing', value: 'Tolerates a hot iron (three dots, up to 200°C), best while slightly damp.' },
      { label: 'Creasing', value: 'Creases easily unless it has a crease-resistant finish.' },
    ],
  },
  denim: {
    origin: 'A sturdy cotton twill woven with indigo-dyed warp yarns and undyed weft. Indigo coats the outside of each yarn and leaves a white core, so denim fades as its surface wears. Selvedge denim is woven on narrow shuttle looms that leave a finished edge.',
    facts: [
      { label: 'Weight', value: 'Measured in ounces per square yard; most jeans are about 12 to 16 oz.' },
      { label: 'Colour', value: 'New dark indigo bleeds onto light fabrics and upholstery, and fades with wear and washing.' },
      { label: 'Shrinkage', value: 'Raw (unsanforised) denim can shrink noticeably on its first wash; sanforised denim barely shrinks.' },
      { label: 'Washing', value: 'Cold, inside out and only when needed, to keep the colour.' },
      { label: 'Ironing', value: 'A hot iron is fine (cotton, three dots), but stretch denim with elastane needs a cooler setting.' },
    ],
  },
  linen: {
    origin: 'Made from bast fibres inside the stem of the flax plant. The stems are retted (partly rotted) to free the fibres, which are then combed and spun. Most of the world’s fibre flax is grown in France, Belgium and the Netherlands.',
    facts: [
      { label: 'Breathability', value: 'Very high; it absorbs moisture and dries quickly, which is why it suits hot weather.' },
      { label: 'Strength', value: 'One of the strongest plant fibres, and stronger when wet.' },
      { label: 'Creasing', value: 'Creases easily; the creases soften with wear and are part of its character.' },
      { label: 'Ironing', value: 'Tolerates a hot iron (three dots, up to 200°C), best while damp.' },
      { label: 'Shrinkage', value: 'Untreated linen can shrink in hot washes; wash at 30–40°C unless the label says otherwise.' },
    ],
  },
  hemp: {
    origin: 'A bast fibre from the stalk of industrial hemp, varieties of Cannabis sativa grown for fibre and seed with very little THC. It is retted and spun much like linen. China is the largest producer of hemp textiles.',
    facts: [
      { label: 'Strength', value: 'Very strong and abrasion-resistant, which suits work jackets, trousers and canvas.' },
      { label: 'Feel', value: 'Coarse at first, softening noticeably with washing and wear.' },
      { label: 'Breathability', value: 'High, like linen.' },
      { label: 'Ironing', value: 'Tolerates a hot iron, best while damp.' },
      { label: 'Washing', value: 'Wash like linen, at 30–40°C; it can shrink a little in hot water.' },
    ],
  },
  wool: {
    origin: 'Shorn once a year from living sheep, then scoured, carded and spun. Australia produces most of the world’s fine merino wool. Woollen yarns are fluffy and warm; worsted yarns are combed smooth for suiting.',
    facts: [
      { label: 'Warmth', value: 'Warm, and stays warm even when damp, because it absorbs moisture into the fibre without feeling wet.' },
      { label: 'Odour', value: 'Resists odour well; airing between wears is often enough.' },
      { label: 'Elasticity', value: 'Its natural crimp lets it stretch and spring back, so it resists wrinkles.' },
      { label: 'Felting', value: 'Heat, water and agitation together make the fibres lock and shrink permanently.' },
      { label: 'Ironing', value: 'Warm iron (two dots, up to 150°C) with steam or a damp press cloth.' },
      { label: 'Pests', value: 'Clothes moths and carpet beetles eat it, especially when it is stored dirty.' },
    ],
  },
  cashmere: {
    origin: 'The fine downy undercoat of cashmere goats, combed or shorn during the spring moult, mainly in China and Mongolia. Each goat gives only a small amount a year, which is why cashmere is expensive.',
    facts: [
      { label: 'Fineness', value: 'Fibres average 19 microns or less in diameter, finer than most sheep’s wool.' },
      { label: 'Warmth', value: 'Very warm for its weight.' },
      { label: 'Pilling', value: 'Pills where it rubs, especially when new; a cashmere comb removes pills gently.' },
      { label: 'Washing', value: 'Hand wash cool with a wool detergent and dry flat, unless the label says dry clean.' },
      { label: 'Ironing', value: 'Avoid; steam lightly or press under a cloth on a cool setting.' },
      { label: 'Pests', value: 'Clothes moths target it; store it clean.' },
    ],
  },
  silk: {
    origin: 'Unwound from the cocoons of silkworms, mostly Bombyx mori fed on mulberry leaves. Each cocoon gives a single continuous filament hundreds of metres long. China and India produce most of the world’s silk.',
    facts: [
      { label: 'Strength', value: 'Strong for its weight, but weaker when wet, so handle it gently in water.' },
      { label: 'Sun and sweat', value: 'Sunlight, perspiration and deodorant weaken and discolour it over time.' },
      { label: 'Washing', value: 'Hand wash cool with a mild detergent, or dry clean if the label says so. Never use chlorine bleach.' },
      { label: 'Ironing', value: 'Cool to warm iron (one to two dots), on the reverse.' },
      { label: 'Water marks', value: 'Some silks spot where drops of water dry; wash the whole garment rather than spot cleaning.' },
    ],
  },
  leather: {
    origin: 'Animal hide, mostly cattle, sheep and goat, and largely a by-product of the meat industry. Tanning stops it rotting. Chrome tanning is fast and the most common; vegetable tanning with bark tannins is slower and develops a deeper patina.',
    facts: [
      { label: 'Breathability', value: 'Breathes and moulds to the wearer, unlike plastic-coated alternatives.' },
      { label: 'Water', value: 'Rain can stain and stiffen it; blot and let it dry naturally, never by a heater.' },
      { label: 'Conditioning', value: 'Clean and condition once or twice a year so it does not dry out and crack.' },
      { label: 'Repair', value: 'Scuffs can be polished out, and tears, linings and zips can be repaired by a leather specialist.' },
    ],
  },
  suede: {
    origin: 'The inner (flesh) side of a hide, split and buffed to raise a soft nap. Nubuck looks similar but is sanded on the outer grain side, so it is stronger.',
    facts: [
      { label: 'Water', value: 'Absorbs water and stains easily; treat it with a protector spray before wearing.' },
      { label: 'Cleaning', value: 'A suede brush lifts the nap and a suede eraser takes off marks.' },
      { label: 'Drying', value: 'Let wet suede dry naturally away from heat, then brush to restore the nap.' },
      { label: 'Durability', value: 'Less hard-wearing than full-grain leather; it scuffs where it rubs.' },
    ],
  },
  'calf-hair': {
    origin: 'Calfskin or cowhide tanned with its short hair left on, often printed or dyed to look like animal markings. Like most leather, it is a by-product of the meat and dairy industries.',
    facts: [
      { label: 'Wear', value: 'The hair rubs away at creases and edges and cannot grow back.' },
      { label: 'Cleaning', value: 'Brush gently with the grain using a soft brush; never a suede brush.' },
      { label: 'Water', value: 'Keep it dry; blot spills at once and let it dry naturally.' },
      { label: 'Repair', value: 'A leather specialist can colour worn patches, but cannot replace the hair.' },
    ],
  },
  shearling: {
    origin: 'A sheepskin or lambskin tanned with the wool left on, so the fleece and the skin are one piece. Faux shearling is usually polyester pile on a fabric backing.',
    facts: [
      { label: 'Warmth', value: 'Very warm and breathable; the wool insulates and lets moisture escape.' },
      { label: 'Water', value: 'The skin marks and stiffens if soaked; dry it slowly at room temperature.' },
      { label: 'Cleaning', value: 'Never machine wash; a specialist leather cleaner can clean the whole coat.' },
      { label: 'Fleece', value: 'Brush the wool lightly so it does not mat.' },
    ],
  },
  velvet: {
    origin: 'Woven as two cloths face to face with extra pile yarns running between them; the pile is cut through the middle, leaving two fabrics with a short, dense upright pile. It is made from silk, viscose, cotton or polyester.',
    facts: [
      { label: 'Pile', value: 'Crushes and shines where it is sat on or pressed; steam lifts it again.' },
      { label: 'Ironing', value: 'Never iron the face; steam it, or press the back over a towel.' },
      { label: 'Washing', value: 'Depends on the fibre: silk and viscose velvets usually need dry cleaning, while many polyester velvets can be washed.' },
      { label: 'Storage', value: 'Hang on a padded hanger with space around it so the pile is not crushed.' },
    ],
  },
  polyester: {
    origin: 'Polyethylene terephthalate (PET), made from petroleum and melted and extruded into filaments. Recycled polyester is made mostly from used PET bottles.',
    facts: [
      { label: 'Moisture', value: 'Absorbs very little water, so it dries quickly but can feel clammy in heat.' },
      { label: 'Odour', value: 'Holds onto body odour more than natural fibres.' },
      { label: 'Pilling', value: 'The fibres are so strong that pills stay attached instead of falling off.' },
      { label: 'Ironing', value: 'Cool iron (one dot, up to 110°C); too much heat melts or glazes it.' },
      { label: 'Microfibres', value: 'Sheds tiny fibres in the wash; cool, full, shorter cycles and a filter bag reduce it.' },
    ],
  },
  nylon: {
    origin: 'A polyamide made from petrochemicals, melted and spun into filaments. DuPont first made it in 1935, and nylon stockings went on sale in 1939.',
    facts: [
      { label: 'Strength', value: 'Very strong and abrasion-resistant, which suits outerwear, bags and hosiery.' },
      { label: 'Stretch', value: 'Stretches and recovers well.' },
      { label: 'Ironing', value: 'Cool iron (one dot) or none; it melts under a hot iron.' },
      { label: 'Sunlight', value: 'Long exposure to sunlight weakens it over time.' },
      { label: 'Drying', value: 'Dries quickly; tumble drying hot can shrink or distort it.' },
    ],
  },
  viscose: {
    origin: 'Wood pulp dissolved with caustic soda and carbon disulphide, then forced through spinnerets into a bath that turns it back into cellulose fibre. The chemicals need careful handling, and responsible producers recover them.',
    facts: [
      { label: 'Feel', value: 'Soft, smooth and fluid, with a drape like silk.' },
      { label: 'Wet strength', value: 'Loses much of its strength when wet, so never wring or stretch it while washing.' },
      { label: 'Shrinkage', value: 'Prone to shrinking in warm water and dryers.' },
      { label: 'Washing', value: 'Cool, gentle cycle or hand wash; some viscose garments need dry cleaning.' },
      { label: 'Ironing', value: 'Warm iron (two dots), on the reverse while slightly damp.' },
    ],
  },
  modal: {
    origin: 'A viscose-type fibre made from beech wood pulp, spun in a modified process that gives it higher strength when wet than standard viscose.',
    facts: [
      { label: 'Feel', value: 'Very soft and smooth, which is why it is common in T-shirts, loungewear and underwear.' },
      { label: 'Wet strength', value: 'Stronger when wet than viscose, so it keeps its shape better in the wash.' },
      { label: 'Shrinkage', value: 'Shrinks less than viscose.' },
      { label: 'Pilling', value: 'Can pill where it rubs.' },
      { label: 'Washing', value: 'Cool to 40°C on a gentle cycle; line or flat dry.' },
    ],
  },
  lyocell: {
    origin: 'Wood pulp dissolved in a non-toxic solvent (NMMO) that is recovered and reused in a closed loop, then spun into fibre. TENCEL is Lenzing’s brand name for lyocell.',
    facts: [
      { label: 'Strength', value: 'Strong both dry and wet.' },
      { label: 'Moisture', value: 'Absorbs moisture well and feels cool and smooth.' },
      { label: 'Surface', value: 'Rough wet handling can raise a fine fuzz (fibrillation), so wash it gently and inside out.' },
      { label: 'Washing', value: 'Cool, gentle cycle; avoid overloading the machine.' },
      { label: 'Ironing', value: 'Warm iron (two dots).' },
    ],
  },
  acrylic: {
    origin: 'Made from acrylonitrile, a petroleum-based chemical, spun into soft, bulky fibres designed to imitate wool.',
    facts: [
      { label: 'Warmth', value: 'Light and warm, but it absorbs little moisture, so it can feel sweaty.' },
      { label: 'Pilling', value: 'Pills readily, and the pills cling because the fibres are strong.' },
      { label: 'Heat', value: 'Heat softens it and sets it stretched or limp; no hot dryer, and dry flat.' },
      { label: 'Ironing', value: 'Cool iron (one dot) at most, or steam from a distance.' },
      { label: 'Colour', value: 'Holds dye well and resists fading.' },
    ],
  },
  elastane: {
    origin: 'A polyurethane-based fibre invented at DuPont in 1958; Lycra is its best-known brand name. It is blended in small amounts with other fibres to add stretch and recovery.',
    facts: [
      { label: 'Stretch', value: 'Stretches several times its own length and springs back.' },
      { label: 'Blends', value: 'A few per cent in jeans and shirts gives comfort; leggings and swimwear use much more.' },
      { label: 'Damage', value: 'Heat, chlorine, sunscreen and body oils break it down, so stretch garments slowly bag out.' },
      { label: 'Drying', value: 'Line dry; tumble drying hot shortens its life.' },
      { label: 'Ironing', value: 'Cool iron at most; heat damages the elastic.' },
    ],
  },
  acetate: {
    origin: 'Cellulose acetate, made from wood pulp or cotton linters treated with acetic acid. Frames are cut and polished from layered blocks or sheets, which gives their deep, mixed colours; as a fabric, acetate is used for linings and evening wear.',
    facts: [
      { label: 'Fit', value: 'An optician can warm it to adjust the fit.' },
      { label: 'Heat', value: 'Warps in high heat, such as on a car dashboard.' },
      { label: 'Cleaning', value: 'Mild soap and water; nail varnish remover (acetone) dissolves it.' },
      { label: 'Skin', value: 'Comfortable and suits most skin.' },
    ],
  },
  'frame-metal': {
    origin: 'Mined metals, refined and often alloyed for strength. Titanium and stainless steel are used for frames, watches and hardware; silver and gold for jewellery, usually alloyed because the pure metals are soft. Plating is a thin layer of one metal over another.',
    facts: [
      { label: 'Titanium', value: 'Very light, strong, corrosion-resistant and hypoallergenic.' },
      { label: 'Stainless steel', value: 'Tough and inexpensive; some grades contain nickel, which irritates some people’s skin.' },
      { label: 'Silver', value: 'Sterling silver is 92.5% silver; it tarnishes with air and sweat and polishes back.' },
      { label: 'Gold', value: 'Pure (24 carat) gold is soft; 18 and 14 carat are harder alloys. Gold-plated pieces wear through where they rub.' },
      { label: 'Brass', value: 'Darkens over time and can leave a green mark on skin.' },
    ],
  },
};
