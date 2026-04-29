import { useQuery } from "@tanstack/react-query";
import { fetchRecipesByOwner } from "../api/recipesFirestore";
import { queryKeys } from "../lib/queryKeys";
import useDB from "./useDB";

export function useOwnerRecipes(ownerId: string | undefined) {
  const db = useDB();
  return useQuery({
    queryKey: queryKeys.recipes.byOwner(ownerId ?? ""),
    queryFn: () => fetchRecipesByOwner(db, ownerId!),
    enabled: !!ownerId,
  });
}
