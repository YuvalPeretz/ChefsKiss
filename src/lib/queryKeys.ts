export const queryKeys = {
  recipes: {
    all: ["recipes"] as const,
    byOwner: (ownerId: string) => ["recipes", "byOwner", ownerId] as const,
  },
  recipeSearch: (prefix: string, limit: number) => ["recipeSearch", prefix, limit] as const,
  userProfile: (uid: string) => ["userProfile", uid] as const,
  userSearch: (prefix: string, limit: number) => ["userSearch", prefix, limit] as const,
};
