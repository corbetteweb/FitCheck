export type CulturalSource = {
  label: string;
  url: string;
  authority: 'museum' | 'cultural_institution' | 'academic' | 'community' | 'other';
};

export type FashionCultureAssociation = {
  id: string;
  name: string;
  /** Broad geography is descriptive, never treated as proof of a single cultural origin. */
  regions: string[];
  communities: string[];
  historicalInfluences: string[];
  contemporaryInterpretations: string[];
  sources: CulturalSource[];
};

export const fashionCultures: FashionCultureAssociation[] = [
  {
    id: 'west-african-textile-traditions',
    name: 'West African textile traditions',
    regions: ['West Africa'],
    communities: [],
    historicalInfluences: ['Regional weaving, dyeing, dress and trade traditions'],
    contemporaryInterpretations: ['Contemporary designers and dress practices may reinterpret historic techniques across local and diasporic contexts.'],
    sources: [],
  },
  {
    id: 'caribbean-dress-traditions',
    name: 'Caribbean dress traditions',
    regions: ['Caribbean'],
    communities: ['Caribbean and Caribbean diaspora communities'],
    historicalInfluences: ['African, Indigenous, South Asian, European and other regional influences shaped through migration, trade, colonization and resistance'],
    contemporaryInterpretations: ['Carnival, formal, everyday and diaspora fashion continue to evolve rather than representing a single Caribbean style.'],
    sources: [],
  },
  {
    id: 'south-asian-textile-traditions',
    name: 'South Asian textile traditions',
    regions: ['South Asia'],
    communities: [],
    historicalInfluences: ['Regional weaving, embroidery, dyeing, printing and draping traditions'],
    contemporaryInterpretations: ['Contemporary dress spans many communities, nations, religions, diasporas and design movements.'],
    sources: [],
  },
];

/** A garment, guide or editorial story can carry several associations without claiming one exclusive origin. */
export type CulturalContext = {
  associationIds: string[];
  note?: string;
  sources?: CulturalSource[];
};
