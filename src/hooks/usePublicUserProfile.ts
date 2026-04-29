import { useQuery } from "@tanstack/react-query";
import { fetchPublicUserProfile } from "../api/usersFirestore";
import { queryKeys } from "../lib/queryKeys";
import useDB from "./useDB";

export type { PublicUserProfile } from "../utils/auth.types";

export function usePublicUserProfile(uid: string | undefined) {
  const db = useDB();
  const query = useQuery({
    queryKey: queryKeys.userProfile(uid ?? ""),
    queryFn: () => fetchPublicUserProfile(db, uid!),
    enabled: !!uid,
  });

  return {
    profile: query.data ?? null,
    loading: query.isLoading,
    refetch: query.refetch,
  };
}
