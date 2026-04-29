import { createSearchParams } from 'react-router';

/** Query key for `/recipesPage/:userId?recipe=<docId>` (view recipe modal). */
export const RECIPE_VIEW_QUERY_KEY = 'recipe';

/** Owner opens public viewer layout: `?preview=viewer`. */
export const PREVIEW_AS_VIEWER_QUERY_KEY = 'preview';
export const PREVIEW_AS_VIEWER_VALUE = 'viewer';

export function recipesPageWithViewRecipe(ownerId: string, recipeId: string) {
  return {
    pathname: `/recipesPage/${ownerId}`,
    search: `?${createSearchParams({ [RECIPE_VIEW_QUERY_KEY]: recipeId }).toString()}`,
  } as const;
}
