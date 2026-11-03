/**
 * Evergreen knowledge as a small graph: materials and guides link to each other, to garment
 * categories, and to catalog brand specialties, so a garment someone owns can lead straight
 * to how to care for, repair, alter and eventually pass it on.
 *
 * Guidance is deliberately general. Garment care labels and specialists take precedence, and
 * guides say so where it matters.
 */
import { type CareProviderCategory, careSources, materialFibers, type MaterialFiber, type MaterialSource } from '@fitcheck/catalog';

import { materialDetails, type MaterialFact } from './materialDetails.ts';

export type GarmentCategory = 'Top' | 'Bottom' | 'Dress' | 'Shoes' | 'Outerwear' | 'Accessory';

export type MaterialFamily = 'plant' | 'animal' | 'leather' | 'pile' | 'synthetic' | 'regenerated' | 'eyewear' | 'metal';

export type Material = {
  id: string;
  name: string;
  /** Spellings found on labels and in what members type, matched case-insensitively. */
  aliases: string[];
  family: MaterialFamily;
  summary: string;
  /** How it wears over time. */
  ageing: string;
  /** Decorative swatch for visual cards; meaning is always carried by text. */
  swatch: string;
  relatedMaterialIds: string[];
  /** Sourced fibre records in @fitcheck/catalog (properties and citations); empty when none apply. */
  fiberIds: string[];
  /** Where it comes from and how it is made (materialDetails.ts). */
  origin: string;
  /** What matters for wearing and caring for it (materialDetails.ts). */
  facts: MaterialFact[];
};

export type GuideTopic =
  | 'care' | 'repair' | 'alteration' | 'construction' | 'provenance'
  | 'longevity' | 'footwear' | 'eyewear' | 'reuse';

export type Guide = {
  id: string;
  topic: GuideTopic;
  title: string;
  summary: string;
  steps: string[];
  /** When a professional is the better choice. */
  seeASpecialist?: string;
  /** Local providers who can help, for the "Find a specialist near you" link. */
  specialists?: CareProviderCategory[];
  materialIds: string[];
  /** Applies to every garment in these categories, whatever the material. */
  categories: GarmentCategory[];
  /** Applies when the garment's catalog brand has one of these specialties. */
  brandSpecialties?: string[];
  /** For the step-by-step tutorial: what to have ready, what to watch out for, and where the advice comes from. */
  tools?: string[];
  warnings?: string[];
  sources?: MaterialSource[];
};

export const TOPIC_LABELS: Record<GuideTopic, string> = {
  care: 'Care',
  repair: 'Repair',
  alteration: 'Alteration',
  construction: 'Construction',
  provenance: 'Origins & labels',
  longevity: 'Longevity',
  footwear: 'Footwear & leather',
  eyewear: 'Eyewear',
  reuse: 'Reuse & passing on',
};

export const FAMILY_LABELS: Record<MaterialFamily, string> = {
  plant: 'Plant fibre',
  animal: 'Animal fibre',
  leather: 'Leather',
  pile: 'Pile fabric',
  synthetic: 'Synthetic',
  regenerated: 'Regenerated cellulose',
  eyewear: 'Eyewear material',
  metal: 'Metal',
};

const materialList: Omit<Material, 'origin' | 'facts'>[] = [
  { id: 'cotton', name: 'Cotton', aliases: ['cotton', 'organic cotton', 'pima', 'supima', 'egyptian cotton'], family: 'plant', summary: 'A soft, breathable plant fibre that takes dye well and is easy to wash.', ageing: 'Softens with washing; can shrink in heat and fade in sun.', swatch: '#E9E1D3', relatedMaterialIds: ['denim', 'linen'], fiberIds: ['material-cotton'] },
  { id: 'denim', name: 'Denim', aliases: ['denim', 'selvedge', 'selvage', 'raw denim', 'jean', 'jeans'], family: 'plant', summary: 'A sturdy cotton twill, usually indigo-dyed warp with a white weft.', ageing: 'Fades where it creases and rubs, recording how it is worn.', swatch: '#2F4A6D', relatedMaterialIds: ['cotton'], fiberIds: ['material-cotton'] },
  { id: 'linen', name: 'Linen', aliases: ['linen', 'flax'], family: 'plant', summary: 'A strong, cool fibre from the flax plant, ideal for heat.', ageing: 'Wrinkles easily and becomes softer and more supple with every wash.', swatch: '#D8CDB4', relatedMaterialIds: ['cotton'], fiberIds: ['material-linen'] },
  { id: 'hemp', name: 'Hemp', aliases: ['hemp'], family: 'plant', summary: 'A durable bast fibre similar to linen, grown with little water.', ageing: 'Starts stiff and softens considerably over years of wear.', swatch: '#B9AE8E', relatedMaterialIds: ['linen'], fiberIds: [] },
  { id: 'wool', name: 'Wool', aliases: ['wool', 'merino', 'lambswool', 'tweed', 'worsted', 'boiled wool', 'shetland', 'woollen', 'woolen', 'wools', 'virgin wool'], family: 'animal', summary: 'A warm, elastic fibre that regulates temperature and resists odour.', ageing: 'Lasts decades with airing and brushing; heat and agitation can felt and shrink it.', swatch: '#8C7B6B', relatedMaterialIds: ['cashmere'], fiberIds: ['material-wool', 'material-merino-wool'] },
  { id: 'cashmere', name: 'Cashmere', aliases: ['cashmere'], family: 'animal', summary: 'A very soft, fine fibre from cashmere goats.', ageing: 'Pills in friction areas; careful de-pilling keeps it looking new for years.', swatch: '#C9B8A6', relatedMaterialIds: ['wool'], fiberIds: [] },
  { id: 'silk', name: 'Silk', aliases: ['silk', 'mulberry silk', 'silk satin', 'silk crepe de chine', 'silk charmeuse'], family: 'animal', summary: 'A smooth, lustrous protein fibre, light yet strong.', ageing: 'Weakened by sunlight, sweat and harsh detergents; water can spot some silks.', swatch: '#E8D8C3', relatedMaterialIds: ['viscose'], fiberIds: ['material-silk'] },
  { id: 'leather', name: 'Leather', aliases: ['leather', 'full grain', 'full-grain', 'calfskin', 'cowhide', 'shell cordovan', 'cordovan', 'patent leather'], family: 'leather', summary: 'Tanned animal hide; strong, mouldable and repairable.', ageing: 'Develops patina and moulds to the wearer; dries and cracks without conditioning.', swatch: '#7A4A2E', relatedMaterialIds: ['suede', 'calf-hair'], fiberIds: [] },
  { id: 'suede', name: 'Suede', aliases: ['suede', 'nubuck'], family: 'leather', summary: 'Leather with a brushed, napped surface.', ageing: 'Marks and absorbs water easily; regular brushing restores the nap.', swatch: '#A47551', relatedMaterialIds: ['leather'], fiberIds: [] },
  { id: 'calf-hair', name: 'Calf hair', aliases: ['calf hair', 'haircalf', 'hair calf', 'pony hair', 'hair on hide', 'hair on leather'], family: 'leather', summary: 'Hide tanned with its short hair left on, often spotted or dyed, used for shoes, bags and belts.', ageing: 'Hair wears away where it rubs and creases, exposing the hide beneath; it cannot grow back, only be protected.', swatch: '#8B5A3C', relatedMaterialIds: ['leather', 'suede'], fiberIds: [] },
  { id: 'shearling', name: 'Shearling', aliases: ['shearling', 'sheepskin', 'toscana'], family: 'leather', summary: 'Sheepskin tanned with the wool left on: suede or leather outside, dense fleece inside.', ageing: 'Warm for decades; the skin side marks and stiffens if soaked, and the fleece mats without brushing.', swatch: '#C49A6C', relatedMaterialIds: ['suede', 'wool', 'leather'], fiberIds: [] },
  { id: 'velvet', name: 'Velvet', aliases: ['velvet', 'velveteen', 'crushed velvet', 'panne velvet', 'devore'], family: 'pile', summary: 'A woven fabric with a short, dense cut pile, made from silk, cotton, viscose or synthetics.', ageing: 'Pile crushes and shines where it is pressed or rubbed; steam lifts it, an iron flattens it.', swatch: '#2F5D46', relatedMaterialIds: ['silk', 'viscose', 'cotton'], fiberIds: [] },
  { id: 'polyester', name: 'Polyester', aliases: ['polyester', 'poly', 'recycled polyester'], family: 'synthetic', summary: 'A durable, quick-drying synthetic made from petroleum or recycled plastic.', ageing: 'Holds shape and colour; can pill and hold odours, and sheds microfibres in the wash.', swatch: '#9AA5B1', relatedMaterialIds: ['nylon'], fiberIds: ['material-polyester'] },
  { id: 'nylon', name: 'Nylon', aliases: ['nylon', 'polyamide'], family: 'synthetic', summary: 'A strong, abrasion-resistant synthetic used in outerwear and hosiery.', ageing: 'Very tough but melts under a hot iron; tears can be patched.', swatch: '#6E7B85', relatedMaterialIds: ['polyester'], fiberIds: ['material-nylon'] },
  { id: 'viscose', name: 'Viscose / rayon', aliases: ['viscose', 'rayon'], family: 'regenerated', summary: 'Fibres regenerated from wood cellulose, with a soft drape.', ageing: 'Weaker when wet and prone to shrinking; gentle washing keeps its shape.', swatch: '#CFC2D6', relatedMaterialIds: ['silk', 'cotton', 'modal', 'lyocell'], fiberIds: ['material-viscose'] },
  { id: 'modal', name: 'Modal', aliases: ['modal', 'tencel modal'], family: 'regenerated', summary: 'A regenerated cellulose fibre spun from beech wood pulp; very soft and smooth, and common in jersey, loungewear and underwear.', ageing: 'Stays soft and resists shrinking better than viscose, but can pill where it rubs.', swatch: '#CBBAD8', relatedMaterialIds: ['viscose', 'lyocell', 'cotton'], fiberIds: ['material-modal'] },
  { id: 'lyocell', name: 'Lyocell', aliases: ['lyocell', 'lycell', 'tencel lyocell'], family: 'regenerated', summary: 'Cellulose fibre made from wood pulp in a closed-loop solvent process; strong, smooth and cool to wear.', ageing: 'Strong even when wet, but rough washing can raise a peach-skin fuzz or pale streaks on the surface.', swatch: '#B4C8BC', relatedMaterialIds: ['viscose', 'modal', 'linen'], fiberIds: ['material-lyocell'] },
  { id: 'acrylic', name: 'Acrylic', aliases: ['acrylic'], family: 'synthetic', summary: 'A light, warm synthetic made to imitate wool, mostly used in knitwear, scarves and hats.', ageing: 'Holds its colour well, but pills readily and can stretch or lose shape with heat.', swatch: '#D5B7B0', relatedMaterialIds: ['wool', 'polyester'], fiberIds: ['material-acrylic'] },
  { id: 'elastane', name: 'Elastane / spandex', aliases: ['elastane', 'spandex', 'lycra'], family: 'synthetic', summary: 'A highly elastic synthetic, blended in small amounts with other fibres to add stretch and recovery.', ageing: 'Heat, chlorine and age break it down, so stretch garments slowly bag out and lose their snap.', swatch: '#B8BDCE', relatedMaterialIds: ['cotton', 'nylon', 'polyester'], fiberIds: ['material-elastane'] },
  { id: 'acetate', name: 'Acetate', aliases: ['acetate', 'cellulose acetate', 'zyl'], family: 'eyewear', summary: 'A plant-based plastic used for frames, with deep, layered colour.', ageing: 'Can be warmed and adjusted by an optician; heat in cars can warp it.', swatch: '#5B3A29', relatedMaterialIds: ['frame-metal'], fiberIds: [] },
  { id: 'frame-metal', name: 'Titanium & metals', aliases: ['titanium', 'beta titanium', 'stainless steel', 'steel', 'metal', 'metal frame', 'monel', 'gold', 'gold plated', 'gold-plated', 'gold vermeil', 'silver', 'sterling silver', 'silver plated', 'silver-plated', 'brass', 'aluminium', 'aluminum', 'platinum'], family: 'metal', summary: 'The metals in frames, jewellery, watches, buckles and hardware. Titanium is very light, strong, corrosion-resistant and hypoallergenic; stainless steel is tough and inexpensive; silver and gold are soft precious metals, and plating is a thin layer over a base metal.', ageing: 'Titanium and stainless steel last for decades and barely tarnish. Silver darkens with air and sweat, brass darkens and can mark skin green, and plating wears through where it rubs. Hinges, clasps, screws and nose pads wear first and are usually replaceable.', swatch: '#A8A9AD', relatedMaterialIds: ['acetate'], fiberIds: [] },
];

export const materials: Material[] = materialList.map((material) => ({ ...material, ...materialDetails[material.id] }));

const guideList: Guide[] = [
  { id: 'read-a-care-label', topic: 'provenance', title: 'Read a care label and fibre content', summary: 'What the symbols, fibre percentages and country of origin tell you.', steps: ['Check fibre content first: it decides how to wash, dry and iron.', 'The tub symbol gives the maximum wash temperature; a hand means hand wash only.', 'A circle means professional cleaning; a crossed-out symbol means avoid that step.', 'Country of origin is where the garment was made, not where the fibre was grown.'], materialIds: [], categories: ['Top', 'Bottom', 'Dress', 'Outerwear', 'Accessory', 'Shoes'] },
  { id: 'spot-quality-construction', topic: 'construction', title: 'Spot quality construction', summary: 'Seams, stitching and finishing that predict how long a garment will last.', steps: ['Look for dense, even stitching and seams with generous allowances you could let out.', 'Patterns that match at seams and pockets suggest care in cutting.', 'Felled or bound seams outlast exposed overlocked edges on hard-wearing pieces.', 'Buttons sewn with a shank, and spare buttons, signal a garment made to be kept.'], materialIds: [], categories: ['Top', 'Bottom', 'Dress', 'Outerwear'] },
  { id: 'wash-wool-by-hand', topic: 'care', title: 'Wash wool and cashmere by hand', summary: 'Gentle, cool washing that avoids felting and shrinking.', steps: ['Air it first: wool often only needs a day on a hanger to freshen.', 'Use cool water and a wool-specific detergent; avoid rubbing or wringing.', 'Squeeze water out, roll in a towel, then dry flat away from direct heat.', 'Store folded, clean, with cedar or lavender to deter moths.'], seeASpecialist: 'Tailored wool jackets and coats are best dry cleaned sparingly by a cleaner you trust.', specialists: ['dry_cleaner'], materialIds: ['wool', 'cashmere'], categories: [] },
  { id: 'remove-pills', topic: 'longevity', title: 'Remove pilling from knitwear', summary: 'Restore a jumper that has bobbled in high-friction areas.', steps: ['Lay the garment flat on a firm surface.', 'Use a fabric comb or sweater stone with light, short strokes.', 'Work in one direction and stop once the surface is smooth.', 'Pilling slows as loose short fibres are removed; it is not a defect.'], materialIds: ['wool', 'cashmere', 'polyester'], categories: [] },
  { id: 'care-for-silk', topic: 'care', title: 'Care for silk', summary: 'Keep silk smooth and its colour true.', steps: ['Hand wash in cool water with a gentle detergent, or follow a dry-clean label.', 'Never wring; press water out in a towel and dry away from sun.', 'Iron inside out on a low setting while slightly damp.', 'Apply perfume and deodorant before dressing; both can mark silk.'], materialIds: ['silk'], categories: [] },
  { id: 'wash-denim-less', topic: 'care', title: 'Wash denim less, and cold', summary: 'Keep indigo and fit for longer.', steps: ['Wash only when dirty, inside out, in cold water.', 'Hang to dry; tumble drying shrinks and stresses the fibres.', 'Spot clean small marks instead of a full wash.', 'Expect raw denim to shrink and fade; that is part of its character.'], materialIds: ['denim'], categories: [] },
  { id: 'care-linen-cotton', topic: 'care', title: 'Wash cotton, linen and hemp', summary: 'Everyday washing that limits shrinking and fading.', steps: ['Wash at the label temperature, usually 30–40°C, with similar colours.', 'Reshape while damp and line dry; linen irons best slightly damp.', 'Dry out of strong sun to slow fading.', 'Embrace linen creases; pressing them flat every time wears the fibres.'], materialIds: ['cotton', 'linen', 'hemp'], categories: [] },
  { id: 'care-regenerated', topic: 'care', title: 'Wash viscose, modal and lyocell', summary: 'Follow the garment label: viscose, modal and lyocell have different wet-strength and care characteristics.', steps: ['Use a cool, gentle cycle in a mesh bag, or hand wash.', 'Do not wring or tumble dry; reshape and dry flat or on a hanger.', 'Iron on low while slightly damp, inside out.'], materialIds: ['viscose', 'modal', 'lyocell'], categories: [] },
  { id: 'care-acrylic', topic: 'care', title: 'Care for acrylic knitwear', summary: 'Acrylic washes easily, but heat stretches it or sets it limp for good, and rubbing makes it pill.', steps: ['Wash inside out on a cool, gentle cycle, or hand wash.', 'Skip the hot dryer: squeeze out water in a towel and dry flat, reshaping it while damp.', 'Never iron directly; if needed, steam lightly from a distance.', 'Take off pills with a fabric comb or shaver, and fold knits rather than hanging them.'], materialIds: ['acrylic'], categories: [] },
  { id: 'care-metals', topic: 'care', title: 'Care for titanium and metal accessories', summary: 'Wipe metal frames, jewellery and hardware dry after wearing, and store pieces apart so they do not scratch or tarnish.', steps: ['Wipe off sweat, sunscreen and make-up with a soft, dry cloth after wearing.', 'Titanium and stainless steel: wash in mild soapy water, rinse, and dry completely.', 'Silver: keep it in a closed bag or with an anti-tarnish strip, and polish with a silver cloth.', 'Plated pieces: no abrasive polishes, chlorine or ultrasonic cleaners; they wear the plating through.', 'Check screws, clasps and hinges now and then, and tighten or replace them before they fail.'], seeASpecialist: 'A jeweller can resize, solder, re-plate or replace clasps; an optician can replace frame hinges, screws and nose pads.', materialIds: ['frame-metal'], categories: [] },
  { id: 'care-synthetics', topic: 'care', title: 'Wash synthetics and reduce microfibres', summary: 'Keep polyester, nylon and other synthetics fresh while shedding less into waterways.', steps: ['Wash full loads on cool, short cycles; friction and heat shed more fibres.', 'A microfibre-catching wash bag or filter reduces shedding.', 'Never iron nylon hot; it melts.', 'Reproof technical shells as the maker recommends to restore water resistance.'], materialIds: ['polyester', 'nylon', 'acrylic', 'elastane'], categories: [] },
  { id: 'darn-a-hole', topic: 'repair', title: 'Darn a hole in knitwear or socks', summary: 'A visible or invisible mend that adds years of wear.', steps: ['Place a darning egg, mushroom or a smooth ball under the hole.', 'Stitch rows across the hole into sound fabric on each side.', 'Weave across those rows at right angles to build a patch.', 'Choose matching yarn to hide it, or a contrast colour to celebrate it.'], materialIds: ['wool', 'cashmere', 'cotton'], categories: [] },
  { id: 'sew-a-button', topic: 'repair', title: 'Sew on a button that stays', summary: 'The most common repair, done properly.', steps: ['Use doubled thread and start from the back of the fabric.', 'Leave a little space under the button so it can sit over the buttonhole.', 'Wrap the thread around the stitches under the button to form a shank.', 'Finish with several small stitches on the back.'], materialIds: [], categories: ['Top', 'Bottom', 'Dress', 'Outerwear'] },
  { id: 'patch-denim', topic: 'repair', title: 'Patch worn denim', summary: 'Reinforce thin areas before they become holes.', steps: ['Repair thinning knees and crotches early, before the fabric splits.', 'Back the area with a slightly larger denim patch inside.', 'Sew dense parallel lines through both layers by hand or machine.', 'Many tailors and denim shops offer this as a quick, inexpensive repair.'], materialIds: ['denim'], categories: [] },
  { id: 'when-to-tailor', topic: 'alteration', title: 'What a tailor can change', summary: 'Small alterations that make a garment fit for years.', steps: ['Easy and affordable: hems, sleeve length, taking in a waist, tapering a leg.', 'Possible but skilled: shortening jacket sleeves with working buttons, adjusting a seat.', 'Rarely worth it: changing shoulders or making something more than one size larger.', 'Check the seam allowance inside before buying something that needs letting out.'], seeASpecialist: 'Bring the shoes you will wear when hemming trousers, so the length is right.', specialists: ['tailor', 'alterations'], materialIds: [], categories: ['Top', 'Bottom', 'Dress', 'Outerwear'] },
  { id: 'leather-shoe-care', topic: 'footwear', title: 'Care for leather shoes', summary: 'Clean, condition, protect, rest.', steps: ['Rotate pairs so leather can dry for a day between wears; use cedar shoe trees.', 'Brush off dirt, then wipe with a barely damp cloth.', 'Condition every few months so the leather does not dry and crack.', 'Polish or cream to restore colour and add a protective layer.'], materialIds: ['leather'], categories: ['Shoes'] },
  { id: 'calf-hair-care', topic: 'care', title: 'Care for calf hair', summary: 'Brush with the grain and keep it dry.', steps: ['Brush gently in the direction the hair lies with a soft brush; never use a suede brush, which pulls hair out.', 'Blot spills at once with a dry cloth, working with the grain.', 'Keep it out of rain; let damp calf hair dry naturally, away from heat.', 'Store shoes and bags so the hair is not crushed or rubbed.'], seeASpecialist: 'Bald patches and deep stains need a leather specialist.', specialists: ['leather_repair'], materialIds: ['calf-hair'], categories: [] },
  { id: 'shearling-care', topic: 'care', title: 'Care for a shearling coat', summary: 'Brush the fleece, protect the skin, never machine wash.', steps: ['Shake out and air the coat after wear; hang it on a broad hanger.', 'Brush the fleece lightly so it does not mat.', 'Treat the suede side with a protector and brush marks away when dry.', 'If it gets soaked, let it dry slowly at room temperature, then brush and gently work the skin to soften it.', 'Store in a breathable cover, never plastic.'], seeASpecialist: 'Cleaning shearling is a specialist job; ordinary dry cleaning can stiffen the skin.', specialists: ['leather_repair', 'specialty_care'], materialIds: ['shearling'], categories: ['Outerwear'] },
  { id: 'velvet-care', topic: 'care', title: 'Care for velvet', summary: 'Steam, never iron, and hang to keep the pile up.', steps: ['Hang velvet on a padded hanger with space around it so the pile is not crushed.', 'Steam from the inside, or hang it in a steamy bathroom, to lift crushed pile.', 'Never press the face with an iron; if you must, press the back over a towel.', 'Brush gently in the direction of the pile with a soft brush.', 'Follow the care label: silk and viscose velvets usually need dry cleaning.'], seeASpecialist: 'Water marks and crushed areas on silk velvet are best left to a dry cleaner.', specialists: ['dry_cleaner'], materialIds: ['velvet'], categories: [] },
  { id: 'suede-care', topic: 'footwear', title: 'Care for suede', summary: 'Keep the nap clean and water marks away.', steps: ['Treat new suede with a protector spray before first wear.', 'Brush with a suede brush to lift the nap and remove dust.', 'Use a suede eraser on marks; let wet suede dry naturally, then brush.'], materialIds: ['suede'], categories: [] },
  { id: 'resole-shoes', topic: 'construction', title: 'Resoling and how shoes are made', summary: 'Why some shoes can be resoled many times and others cannot.', steps: ['Goodyear-welted and Blake-stitched shoes are stitched to the sole and can be resoled.', 'Look for stitching around the edge of the sole and a separate heel stack.', 'Cemented (glued) shoes are lighter but are harder to resole well.', 'Resole before wear reaches the welt or the insole to keep the upper sound.'], seeASpecialist: 'A cobbler can tell you whether a resole or a half-sole and heel is enough.', specialists: ['cobbler'], materialIds: ['leather'], categories: ['Shoes'] },
  { id: 'leather-jacket-care', topic: 'care', title: 'Care for a leather jacket or bag', summary: 'Leather that is fed and stored well lasts for decades.', steps: ['Wipe with a damp cloth and let it dry naturally away from heat.', 'Condition once or twice a year, testing on a hidden area first.', 'Hang jackets on a broad hanger; stuff bags to keep their shape.', 'Store in breathable cotton, never plastic.'], seeASpecialist: 'Tears, lining replacement and colour restoration are best left to a leather specialist.', specialists: ['leather_repair', 'cobbler'], materialIds: ['leather'], categories: ['Outerwear', 'Accessory'] },
  { id: 'clean-eyewear', topic: 'eyewear', title: 'Clean glasses without scratching them', summary: 'The everyday routine that keeps lenses clear and coatings intact.', steps: ['Rinse lenses under lukewarm water to remove grit first.', 'Use a drop of mild dish soap, rinse, then dry with a clean microfibre cloth.', 'Avoid paper towels, clothing and household glass cleaners, which scratch or strip coatings.', 'Store in a hard case, lenses up, never on a car dashboard.'], materialIds: ['acetate'], categories: [], brandSpecialties: ['eyewear'] },
  { id: 'adjust-eyewear', topic: 'eyewear', title: 'Keep frames fitting and repairable', summary: 'Small adjustments and parts keep good frames going for years.', steps: ['Take glasses off with both hands to avoid stretching the hinges.', 'Loose screws and slipping fit are quick fixes at most opticians.', 'Nose pads, temple tips and screws are replaceable parts.', 'Heat can warp acetate: keep frames out of hot cars.'], seeASpecialist: 'Let an optician warm and bend acetate or titanium frames; doing it cold can snap them.', materialIds: ['acetate'], categories: [], brandSpecialties: ['eyewear'] },
  { id: 'store-seasonally', topic: 'longevity', title: 'Store clothes between seasons', summary: 'Clean, dry, breathable storage prevents moths, mildew and yellowing.', steps: ['Clean everything before storing; moths and stains target worn garments.', 'Fold knitwear; hang structured coats and jackets on shaped hangers.', 'Use breathable cotton bags or boxes rather than plastic.', 'Check stored wool every few months for signs of moths.'], materialIds: ['wool', 'cashmere', 'silk'], categories: ['Outerwear'] },
  { id: 'resell-or-pass-on', topic: 'reuse', title: 'Resell, swap or pass on', summary: 'Give a garment its next life, and its story with it.', steps: ['Clean and repair before passing a garment on; small fixes raise value.', 'Photograph labels and any wear honestly when reselling.', 'Swap with friends or community groups for pieces that no longer fit.', 'Write down where it came from and what it has been through; provenance makes clothes worth keeping.'], materialIds: [], categories: ['Top', 'Bottom', 'Dress', 'Outerwear', 'Shoes', 'Accessory'] },
  { id: 'stain-basics', topic: 'care', title: 'Stain basics', summary: 'Act fast, blot, and use cold water first.', steps: ['Blot, do not rub, to lift as much as possible.', 'Rinse from the back of the fabric with cold water; hot water can set protein stains.', 'Test any stain remover on a hidden area first.', 'Take delicate, dry-clean-only or valuable pieces straight to a cleaner and tell them what the stain is.'], materialIds: [], categories: ['Top', 'Bottom', 'Dress', 'Outerwear'] },
];

const { ftcCareLabeling, ugaUnderstandFibers, woolmarkWash, woolmarkCare, aciMicrofibers } = careSources;

/** Tutorial details for at-home care and repair. Sources are cited only where they cover the guide. */
const tutorialDetails: Record<string, Pick<Guide, 'tools' | 'warnings' | 'sources'>> = {
  'wash-wool-by-hand': { tools: ['A clean basin or sink', 'Wool detergent', 'Two clean towels'], warnings: ['Hot water and rubbing felt and shrink wool for good.', 'Never wring or hang wet knitwear; it stretches out of shape.'], sources: [woolmarkWash, woolmarkCare, ftcCareLabeling] },
  'remove-pills': { tools: ['A fabric comb, sweater stone or fabric shaver', 'A flat, firm surface'], warnings: ['Light strokes only: pressing hard on a fine knit can thin it or make a hole.'] },
  'care-for-silk': { tools: ['A clean basin', 'Gentle detergent', 'A clean towel', 'An iron with a low setting'], warnings: ['No chlorine bleach; it damages silk.', 'If the label says dry clean only, take it to a cleaner.'], sources: [ugaUnderstandFibers, ftcCareLabeling] },
  'wash-denim-less': { tools: ['A clean cloth for spot cleaning'], warnings: ['New dark denim bleeds indigo: wash it separately and keep it off light seats and bags at first.'], sources: [ftcCareLabeling] },
  'care-linen-cotton': { tools: ['Detergent for colours or whites', 'A drying line or rack'], warnings: ['Hot washes and tumble drying can shrink cotton; follow the label temperature.'], sources: [ugaUnderstandFibers, ftcCareLabeling] },
  'care-regenerated': { tools: ['A mesh laundry bag', 'Gentle detergent', 'A hanger or drying rack'], warnings: ['Viscose is weak when wet: never wring or pull it into shape while soaking.'], sources: [ugaUnderstandFibers, ftcCareLabeling] },
  'care-acrylic': { tools: ['Gentle detergent', 'A clean towel', 'A fabric comb or shaver'], warnings: ['Heat sets acrylic permanently stretched or limp: no hot dryer and no direct iron.'], sources: [ugaUnderstandFibers, ftcCareLabeling] },
  'care-synthetics': { tools: ['A microfibre-catching wash bag or filter'], warnings: ['A hot iron melts nylon and polyester; use a low setting or none.'], sources: [aciMicrofibers, ftcCareLabeling] },
  'care-metals': { tools: ['A soft, dry cloth', 'Mild soap and water', 'A silver polishing cloth, for silver'], warnings: ['Abrasive polishes, chlorine and ultrasonic cleaners wear plating through.'] },
  'darn-a-hole': { tools: ['A darning needle', 'Yarn in a similar weight', 'A darning egg, mushroom or smooth ball', 'Small scissors'], warnings: ['Take care with the needle and scissors.', 'If the fabric around the hole is thin and tearing, a darn will not hold; ask a repair service.'] },
  'sew-a-button': { tools: ['A needle', 'Strong thread', 'The button', 'A pin or matchstick to space the shank', 'Small scissors'], warnings: ['Take care with the needle and scissors.'] },
  'patch-denim': { tools: ['A denim patch slightly larger than the worn area', 'Pins', 'A needle and strong thread, or a sewing machine', 'Scissors'], warnings: ['Take care with the needle and scissors.', 'Split crotch seams and large tears are quicker and stronger repaired by a tailor or denim shop.'] },
  'leather-shoe-care': { tools: ['A soft brush', 'A barely damp cloth', 'Leather conditioner', 'Polish or cream in a matching colour', 'Cedar shoe trees'], warnings: ['Test conditioner and polish on a hidden spot first; they can darken leather.'] },
  'suede-care': { tools: ['A suede brush', 'A suede eraser', 'Suede protector spray'], warnings: ['Use protector spray outdoors or with good ventilation.', 'Never dry wet suede with heat; it hardens and cracks.'] },
  'stain-basics': { tools: ['A clean white cloth', 'Cold water', 'A stain remover suited to the fabric'], warnings: ['Never mix cleaning products; bleach with ammonia or acids gives off toxic gases.', 'No heat (dryer or iron) until the stain is gone; heat sets it.'], sources: [ftcCareLabeling] },
};

export const guides: Guide[] = guideList.map((guide) => ({ ...guide, ...tutorialDetails[guide.id] }));

const materialById = new Map(materials.map((material) => [material.id, material]));
const guideById = new Map(guides.map((guide) => [guide.id, guide]));

export function findMaterial(id?: string) {
  return id ? materialById.get(id) : undefined;
}

const fiberById = new Map(materialFibers.map((fiber) => [fiber.id, fiber]));

/** The sourced fibre records behind a material, for properties and citations. */
export function fibersForMaterial(material: Material): MaterialFiber[] {
  return material.fiberIds.map((id) => fiberById.get(id)).filter((fiber): fiber is MaterialFiber => Boolean(fiber));
}

export function findGuide(id?: string) {
  return id ? guideById.get(id) : undefined;
}

export function guidesForMaterial(materialId: string) {
  return guides.filter((guide) => guide.materialIds.includes(materialId));
}

export function materialsForGuide(guide: Guide) {
  return guide.materialIds.map(findMaterial).filter((material): material is Material => Boolean(material));
}

export function guidesForTopic(topic: GuideTopic) {
  return guides.filter((guide) => guide.topic === topic);
}

function normalize(value: string) {
  return value.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/**
 * Match free text such as "80% wool, 20% nylon" or "Selvedge denim" to materials by whole
 * words. Denim implies cotton, so only the more specific node is kept.
 */
export function materialsInText(text?: string): Material[] {
  if (!text?.trim()) return [];
  const haystack = ` ${normalize(text).replace(/[^a-z0-9%]+/g, ' ')} `;
  const found = new Set<string>();
  for (const material of materials) {
    // Whole words only: "polyamide" must not match "poly", nor "woolly" match "wool".
    if (material.aliases.some((alias) => haystack.includes(` ${normalize(alias)} `))) found.add(material.id);
  }
  // A denim match already implies cotton; keep the more specific node only.
  if (found.has('denim')) found.delete('cotton');
  return materials.filter((material) => found.has(material.id));
}

export type GarmentLike = { category?: string; material?: string; brandSpecialties?: string[] };

/**
 * Guides for a garment someone owns: those linked to its materials, those for its category,
 * and those for its brand's specialty (e.g. eyewear). Material-specific guides come first.
 */
export function guidesForGarment({ category, material, brandSpecialties = [] }: GarmentLike): Guide[] {
  const matched = materialsInText(material).map((item) => item.id);
  const byMaterial = guides.filter((guide) => guide.materialIds.some((id) => matched.includes(id)));
  const bySpecialty = guides.filter((guide) => guide.brandSpecialties?.some((specialty) => brandSpecialties.includes(specialty)));
  const byCategory = guides.filter((guide) => category && guide.categories.includes(category as GarmentCategory));
  const ordered = [...byMaterial, ...bySpecialty, ...byCategory];
  return ordered.filter((guide, index) => ordered.findIndex((item) => item.id === guide.id) === index);
}

/**
 * The one care guide to show for a garment. Glasses and shoes get their own care before generic
 * fabric care, so sunglasses in acrylic and titanium are not told to wash like a polyester shirt.
 */
export function careGuideFor(garmentGuides: Guide[]): Guide | undefined {
  return garmentGuides.find((guide) => guide.topic === 'eyewear' || guide.topic === 'footwear') ?? garmentGuides.find((guide) => guide.topic === 'care');
}
