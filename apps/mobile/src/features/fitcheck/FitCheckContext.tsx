import { createContext, type ReactNode, useContext, useMemo, useReducer } from 'react';

export type GarmentDraft = {
  id: string;
  category: string;
  brandId?: string;
  customBrandName?: string;
  makerId?: string;
  retailerId?: string;
  customRetailerName?: string;
  storeLocationId?: string;
  customStoreLocationName?: string;
  productId?: string;
  productName?: string;
  color?: string;
  material?: string;
  styleTags?: string;
  price?: string;
  sourceType?: 'owned' | 'thrifted' | 'borrowed' | 'new';
};

export type FitCheckDraft = {
  imageUri?: string;
  garments: GarmentDraft[];
};

export type PublishedFitCheck = {
  id: string;
  imageUri: string;
  garments: GarmentDraft[];
  publishedAt: string;
};

type State = {
  draft: FitCheckDraft;
  published: PublishedFitCheck[];
};

type Action =
  | { type: 'setImage'; imageUri: string }
  | { type: 'setGarments'; garments: GarmentDraft[] }
  | { type: 'resetDraft' }
  | { type: 'publish'; fitCheck: PublishedFitCheck };

const initialState: State = { draft: { garments: [] }, published: [] };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'setImage':
      return { ...state, draft: { ...state.draft, imageUri: action.imageUri } };
    case 'setGarments':
      return { ...state, draft: { ...state.draft, garments: action.garments } };
    case 'resetDraft':
      return { ...state, draft: { garments: [] } };
    case 'publish':
      return { ...state, published: [action.fitCheck, ...state.published] };
    default:
      return state;
  }
}

type FitCheckContextValue = State & {
  setDraftImage: (imageUri: string) => void;
  setDraftGarments: (garments: GarmentDraft[]) => void;
  publishDraft: () => Promise<PublishedFitCheck>;
  resetDraft: () => void;
  getPublishedFitCheck: (id: string) => PublishedFitCheck | undefined;
};

const FitCheckContext = createContext<FitCheckContextValue | null>(null);

export function FitCheckProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const value = useMemo<FitCheckContextValue>(
    () => ({
      ...state,
      setDraftImage: (imageUri) => dispatch({ type: 'setImage', imageUri }),
      setDraftGarments: (garments) => dispatch({ type: 'setGarments', garments }),
      resetDraft: () => dispatch({ type: 'resetDraft' }),
      getPublishedFitCheck: (id) => state.published.find((fit) => fit.id === id),
      publishDraft: async () => {
        if (!state.draft.imageUri) throw new Error('A FitCheck photo is required.');
        const fitCheck: PublishedFitCheck = {
          id: `fit-${Date.now()}`,
          imageUri: state.draft.imageUri,
          garments: state.draft.garments,
          publishedAt: new Date().toISOString(),
        };
        await Promise.resolve();
        dispatch({ type: 'publish', fitCheck });
        dispatch({ type: 'resetDraft' });
        return fitCheck;
      },
    }),
    [state],
  );

  return <FitCheckContext.Provider value={value}>{children}</FitCheckContext.Provider>;
}

export function useFitCheck() {
  const value = useContext(FitCheckContext);
  if (!value) throw new Error('useFitCheck must be used inside FitCheckProvider.');
  return value;
}
