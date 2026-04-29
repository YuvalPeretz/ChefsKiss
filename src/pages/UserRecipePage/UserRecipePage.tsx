import { useEffect, useMemo, useRef } from 'react';
import { useParams, useSearchParams } from 'react-router';
import useUser from '../../hooks/useUser';
import { usePublicUserProfile } from '../../hooks/usePublicUserProfile';
import { useOwnerRecipes } from '../../hooks/useOwnerRecipes';
import { useAtom } from 'jotai';
import { currentRecipeAtom, isViewModalVisibleAtom, searchQueryAtom } from '../../atom';
import RecipeViewer from '../../components/RecipeViewer/RecipeViewer';
import ViewerChannelLayout from '../../components/UserRecipePage/ViewerChannelLayout';
import OwnerRecipeWorkspace from '../../components/UserRecipePage/OwnerRecipeWorkspace';
import {
  PREVIEW_AS_VIEWER_QUERY_KEY,
  PREVIEW_AS_VIEWER_VALUE,
  RECIPE_VIEW_QUERY_KEY,
} from '../../utils/recipeNavigation';

/**
 * Page mode is owner-only when the signed-in user matches `pageUserId`.
 * Admin / cross-owner editing is not supported (see firestore.rules).
 */
export default function UserRecipePage() {
  const params = useParams();
  const [searchParams] = useSearchParams();
  const pageUserId = params.userId;
  const recipeId = searchParams.get(RECIPE_VIEW_QUERY_KEY) ?? undefined;

  const { user } = useUser();
  const isOwner = !!user && user.uuid === pageUserId;
  const previewAsViewer =
    searchParams.get(PREVIEW_AS_VIEWER_QUERY_KEY) === PREVIEW_AS_VIEWER_VALUE;
  const showOwnerWorkspace = isOwner && !previewAsViewer;
  const pageMode = useMemo(
    () => (showOwnerWorkspace ? ('owner' as const) : ('viewer' as const)),
    [showOwnerWorkspace]
  );

  const { profile, loading: profileLoading, refetch: refetchProfile } = usePublicUserProfile(pageUserId);
  const { data: recipes } = useOwnerRecipes(pageUserId);

  const setCurrentRecipe = useAtom(currentRecipeAtom)[1];
  const setIsViewModalVisible = useAtom(isViewModalVisibleAtom)[1];
  const setSearchQuery = useAtom(searchQueryAtom)[1];
  const lastLoadedOwnerRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!pageUserId) return;
    if (lastLoadedOwnerRef.current !== pageUserId) {
      lastLoadedOwnerRef.current = pageUserId;
      setSearchQuery('');
    }
  }, [pageUserId, setSearchQuery]);

  useEffect(() => {
    if (!recipeId || !recipes) return;
    const found = recipes.find((r) => r.id === recipeId);
    if (found) {
      setCurrentRecipe(found);
      setIsViewModalVisible(true);
    }
  }, [recipeId, recipes, setCurrentRecipe, setIsViewModalVisible]);

  useEffect(() => {
    if (recipeId) return;
    setIsViewModalVisible(false);
  }, [recipeId, setIsViewModalVisible]);

  if (!pageUserId) return null;

  if (pageMode === 'owner') {
    return (
      <OwnerRecipeWorkspace
        pageUserId={pageUserId}
        profile={profile}
        profileLoading={profileLoading}
        onProfileSaved={refetchProfile}
      />
    );
  }

  return (
    <>
      <ViewerChannelLayout
        pageUserId={pageUserId}
        profile={profile}
        profileLoading={profileLoading}
        showExitPreviewBar={isOwner && previewAsViewer}
      />
      <RecipeViewer />
    </>
  );
}
