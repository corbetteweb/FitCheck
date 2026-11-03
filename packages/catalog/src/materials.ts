import type { FabricConstruction, MaterialFiber } from './types.ts';

const FTC = {
  label: 'FTC Care Labeling Rule',
  url: 'https://www.ftc.gov/legal-library/browse/rules/care-labeling-textile-wearing-apparel-certain-piece-goods-text',
  authority: 'regulator' as const,
};

const UGA_FIBERS = {
  label: 'University of Georgia Textile Basics — Fiber Types',
  url: 'https://site.extension.uga.edu/textiles/textile-basics/fiber-types/',
  authority: 'university' as const,
};

const UGA_UNDERSTAND = {
  label: 'University of Georgia Textile Basics — Understand Your Fibers',
  url: 'https://site.extension.uga.edu/textiles/textile-basics/understand-your-fibers/',
  authority: 'university' as const,
};

const WOOLMARK_WASH = {
  label: 'Woolmark — How to Wash Wool',
  url: 'https://www.woolmark.com/care/how-to-wash-wool/',
  authority: 'industry_authority' as const,
};

const WOOLMARK_CARE = {
  label: 'Woolmark — Care for Wool',
  url: 'https://www.woolmark.com/care/care-for-wool/',
  authority: 'industry_authority' as const,
};

const LENZING = {
  label: 'Lenzing terminology and glossary',
  url: 'https://reports.lenzing.com/annual-and-sustainability-report/2025/company/glossary.html',
  authority: 'manufacturer' as const,
};

const ACI_MICROFIBERS = {
  label: 'American Cleaning Institute — Microplastics & Laundry',
  url: 'https://www.cleaninginstitute.org/cleaning-tips/clean-home/ask-aci/ask-aci-microplastics-laundry',
  authority: 'industry_authority' as const,
};

/** Sourced care references, shared with knowledge guides so they cite the same records. */
export const careSources = {
  ftcCareLabeling: FTC,
  ugaFiberTypes: UGA_FIBERS,
  ugaUnderstandFibers: UGA_UNDERSTAND,
  woolmarkWash: WOOLMARK_WASH,
  woolmarkCare: WOOLMARK_CARE,
  aciMicrofibers: ACI_MICROFIBERS,
};

export const materialFibers: MaterialFiber[] = [
  {
    id: 'material-cotton',
    name: 'Cotton',
    aliases: [],
    family: 'natural',
    source: 'plant',
    properties: { absorbency: 'high', wrinkleResistance: 'low to moderate', heatSensitivity: 'varies by finish and garment construction' },
    guidance: { wash: 'Follow the garment care label; construction, dye, and finish affect safe temperature and cycle.' },
    sources: [FTC, UGA_FIBERS],
  },
  {
    id: 'material-linen',
    name: 'Linen',
    aliases: ['flax'],
    family: 'natural',
    source: 'plant',
    properties: { absorbency: 'high', wrinkleResistance: 'low', heatSensitivity: 'varies by finish and garment construction' },
    guidance: { wash: 'Follow the garment care label; untreated linen can shrink.', longevity: 'Avoid assuming all linen garments tolerate high heat.' },
    sources: [FTC, UGA_FIBERS],
  },
  {
    id: 'material-wool',
    name: 'Wool',
    aliases: [],
    family: 'natural',
    source: 'animal',
    properties: { absorbency: 'high', elasticity: 'good', wrinkleResistance: 'good', heatSensitivity: 'high' },
    guidance: {
      wash: 'If the care label permits machine washing, use a wool/delicate cycle and a mild neutral detergent.',
      drying: 'Flat drying is commonly appropriate for knitwear when the care label permits.',
      storage: 'Store clean; fold knitted garments and use shaped or padded hangers for woven garments.',
    },
    sources: [FTC, UGA_FIBERS, WOOLMARK_WASH, WOOLMARK_CARE],
  },
  {
    id: 'material-merino-wool',
    name: 'Merino wool',
    aliases: ['merino'],
    family: 'natural',
    source: 'animal',
    subtypeOf: 'material-wool',
    properties: { absorbency: 'high', elasticity: 'good', wrinkleResistance: 'good', heatSensitivity: 'high' },
    guidance: { wash: 'Do not assume dry-clean-only; many Merino garments are washable when their care label permits.' },
    sources: [FTC, WOOLMARK_WASH],
  },
  {
    id: 'material-silk',
    name: 'Silk',
    aliases: [],
    family: 'natural',
    source: 'animal',
    properties: { absorbency: 'good', elasticity: 'moderate', heatSensitivity: 'high' },
    guidance: { wash: 'Treat as delicate and follow the garment care label.', longevity: 'Avoid strong alkalinity, high heat, and prolonged sunlight.' },
    sources: [FTC, UGA_FIBERS],
  },
  {
    id: 'material-viscose',
    name: 'Viscose',
    aliases: ['rayon'],
    family: 'regenerated',
    source: 'cellulose',
    properties: { absorbency: 'high', elasticity: 'low', heatSensitivity: 'moderate' },
    guidance: { wash: 'Follow the care label closely; some rayon/viscose constructions weaken when wet and can shrink or stretch.' },
    sources: [FTC, UGA_UNDERSTAND],
  },
  {
    id: 'material-modal',
    name: 'Modal',
    aliases: ['TENCEL modal'],
    family: 'regenerated',
    source: 'cellulose',
    properties: { absorbency: 'high', elasticity: 'moderate', wrinkleResistance: 'moderate' },
    guidance: { wash: 'Use garment-specific care instructions rather than inheriting traditional rayon rules.' },
    sources: [FTC, LENZING],
  },
  {
    id: 'material-lyocell',
    name: 'Lyocell',
    aliases: ['TENCEL lyocell', 'lycell'],
    family: 'regenerated',
    source: 'cellulose',
    properties: { absorbency: 'high', elasticity: 'moderate', wrinkleResistance: 'moderate' },
    guidance: { wash: 'Follow garment-specific care instructions; finishing, blends, and construction can change appropriate care.' },
    sources: [FTC, LENZING],
  },
  {
    id: 'material-polyester',
    name: 'Polyester',
    aliases: [],
    family: 'synthetic',
    source: 'petrochemical',
    properties: { absorbency: 'low', wrinkleResistance: 'high', heatSensitivity: 'high', pillingTendency: 'possible' },
    guidance: {
      wash: 'Follow the care label and pretreat oily stains where appropriate.',
      ironing: 'Use lower heat when the care label permits ironing.',
      environmental: 'When the care label permits, colder water and shorter/gentler cycles may reduce microfiber shedding.',
    },
    sources: [FTC, UGA_UNDERSTAND, ACI_MICROFIBERS],
  },
  {
    id: 'material-nylon',
    name: 'Nylon',
    aliases: ['polyamide'],
    family: 'synthetic',
    source: 'petrochemical',
    properties: { absorbency: 'low', elasticity: 'good', heatSensitivity: 'high', abrasionSensitivity: 'low' },
    guidance: { wash: 'Favor lower heat and follow the garment care label.', environmental: 'Gentler laundering may reduce microfiber shedding when permitted by the label.' },
    sources: [FTC, UGA_FIBERS, ACI_MICROFIBERS],
  },
  {
    id: 'material-acrylic',
    name: 'Acrylic',
    aliases: [],
    family: 'synthetic',
    source: 'petrochemical',
    properties: { absorbency: 'low', wrinkleResistance: 'high', heatSensitivity: 'high', pillingTendency: 'possible' },
    guidance: { wash: 'Use gentle/lower-temperature care when the garment label permits.', environmental: 'Gentler laundering may reduce microfiber shedding when permitted by the label.' },
    sources: [FTC, UGA_FIBERS, ACI_MICROFIBERS],
  },
  {
    id: 'material-elastane',
    name: 'Elastane',
    aliases: ['spandex', 'Lycra'],
    family: 'synthetic',
    source: 'petrochemical',
    properties: { elasticity: 'very high', heatSensitivity: 'high' },
    guidance: { wash: 'Care for blends according to the complete garment composition and manufacturer care label.' },
    sources: [FTC, UGA_FIBERS],
  },
  {
    id: 'material-olefin',
    name: 'Olefin',
    aliases: ['polypropylene'],
    family: 'synthetic',
    source: 'petrochemical',
    properties: { absorbency: 'very low', heatSensitivity: 'very high', abrasionSensitivity: 'low' },
    guidance: { ironing: 'Avoid high heat; 100% olefin can be damaged by ironing.', wash: 'Follow the garment care label.' },
    sources: [FTC, UGA_UNDERSTAND],
  },
  {
    id: 'material-ramie',
    name: 'Ramie',
    aliases: [],
    family: 'natural',
    source: 'plant',
    properties: { absorbency: 'high', wrinkleResistance: 'low', abrasionSensitivity: 'moderate to high at repeated creases' },
    guidance: { longevity: 'Avoid harsh abrasion and repeated sharp creasing; follow the garment care label.' },
    sources: [FTC, UGA_UNDERSTAND],
  },
];

export const fabricConstructions: FabricConstruction[] = [
  { id: 'construction-knit', name: 'Knit', aliases: [], description: 'Loops of yarn intermeshed to create a flexible textile structure.', fiberIndependent: true },
  { id: 'construction-woven', name: 'Woven', aliases: [], description: 'Warp and weft yarns interlaced at angles to form a textile structure.', fiberIndependent: true },
  { id: 'construction-denim', name: 'Denim', aliases: [], description: 'A durable twill construction commonly associated with cotton but also used in blends.', fiberIndependent: true },
  { id: 'construction-jersey', name: 'Jersey', aliases: [], description: 'A knit construction used across many natural, regenerated, and synthetic fibers.', fiberIndependent: true },
  { id: 'construction-satin', name: 'Satin', aliases: [], description: 'A weave structure with a smooth face; satin is a construction and is not synonymous with silk.', fiberIndependent: true },
  { id: 'construction-twill', name: 'Twill', aliases: [], description: 'A woven structure recognizable by diagonal ribs.', fiberIndependent: true },
  { id: 'construction-fleece', name: 'Fleece', aliases: [], description: 'A raised or napped textile surface that can be made from multiple fiber types.', fiberIndependent: true },
  { id: 'construction-velvet', name: 'Velvet', aliases: [], description: 'A pile fabric construction that can be produced from multiple fiber types.', fiberIndependent: true },
  { id: 'construction-canvas', name: 'Canvas', aliases: [], description: 'A durable plain-weave construction made from various fibers.', fiberIndependent: true },
];
