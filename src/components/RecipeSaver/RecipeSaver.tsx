import useUser from "../../hooks/useUser";
import { usePublicUserProfile } from "../../hooks/usePublicUserProfile";
import OwnerRecipeWorkspace from "../UserRecipePage/OwnerRecipeWorkspace";

type RecipeSaverProps = {};

export default function RecipeSaver({}: RecipeSaverProps) {
  const { user } = useUser();
  const pageUserId = user?.uuid;
  const { profile, loading: profileLoading, refetch } = usePublicUserProfile(pageUserId);

  if (!pageUserId) {
    return null;
  }

  return (
    <OwnerRecipeWorkspace
      pageUserId={pageUserId}
      profile={profile}
      profileLoading={profileLoading}
      onProfileSaved={refetch}
    />
  );
}
