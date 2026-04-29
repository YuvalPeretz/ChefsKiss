import type { QueryClient } from "@tanstack/react-query";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { collection, deleteDoc, doc, setDoc } from "firebase/firestore";
import { message } from "antd";
import { useCallback } from "react";
import { recipeToFirestorePayload } from "../api/recipesFirestore";
import { queryKeys } from "../lib/queryKeys";
import useDB from "./useDB";
import { Recipe } from "../utils/types";
import { normalizeForSearch } from "../utils/recipeSearchIndex";
import useUser from "./useUser";

type useRecipesProps = {};

const collectionName = "recipes";

function invalidateAfterRecipeWrite(queryClient: QueryClient, ownerId: string) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.recipes.byOwner(ownerId) });
  void queryClient.invalidateQueries({ queryKey: ["recipeSearch"] });
}

export default function useRecipes({}: useRecipesProps = {}) {
  const db = useDB();
  const queryClient = useQueryClient();
  const { user } = useUser();

  const addRecipeMutation = useMutation({
    mutationFn: async (recipe: Recipe) => {
      if (!user) {
        message.error("עליך להתחבר כדי להוסיף מתכון.");
        throw new Error("unauthorized");
      }
      const nameLower = normalizeForSearch(recipe.name || "");
      const recipesCollection = collection(db, collectionName);
      const newRef = doc(recipesCollection);
      const payload = recipeToFirestorePayload(recipe, {
        id: newRef.id,
        ownerId: user.uuid,
        nameLower,
      });
      await setDoc(newRef, payload);
    },
    onSuccess: () => {
      if (!user) return;
      invalidateAfterRecipeWrite(queryClient, user.uuid);
      message.success("מתכון נוסף בהצלחה");
    },
    onError: (error: unknown) => {
      if (error instanceof Error && error.message === "unauthorized") return;
      message.error("העלאת מתכון נכשלה: " + error);
    },
  });

  const updateRecipeMutation = useMutation({
    mutationFn: async ({ id, recipe }: { id: string; recipe: Recipe }) => {
      if (!user) {
        message.error("עליך להתחבר כדי לעדכן מתכון.");
        throw new Error("unauthorized");
      }
      if (recipe.ownerId && recipe.ownerId !== user.uuid) {
        message.error("אין לך הרשאה לעדכן מתכון זה.");
        throw new Error("forbidden");
      }
      const nameLower = normalizeForSearch(recipe.name || "");
      const payload = recipeToFirestorePayload(recipe, {
        id,
        ownerId: user.uuid,
        nameLower,
      });
      const documentRef = doc(db, collectionName, id);
      await setDoc(documentRef, payload, { merge: true });
    },
    onSuccess: () => {
      if (!user) return;
      invalidateAfterRecipeWrite(queryClient, user.uuid);
      message.success("מתכון עודכן בהצלחה");
    },
    onError: (error: unknown) => {
      if (error instanceof Error && (error.message === "unauthorized" || error.message === "forbidden"))
        return;
      message.error("עדכון מתכון נכשל: " + error);
    },
  });

  const removeRecipeMutation = useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      await deleteDoc(doc(db, collectionName, id));
    },
    onError: (error: unknown) => {
      message.error("מחיקת מתכון נכשלה: " + error);
    },
  });

  const addRecipe = useCallback(
    (recipe: Recipe) => addRecipeMutation.mutateAsync(recipe),
    [addRecipeMutation]
  );

  const updateRecipe = useCallback(
    (id: string, updatedRecipe: Recipe) => updateRecipeMutation.mutateAsync({ id, recipe: updatedRecipe }),
    [updateRecipeMutation]
  );

  const removeRecipe = useCallback(
    async (id: string, ownerId: string) => {
      await removeRecipeMutation.mutateAsync({ id });
      invalidateAfterRecipeWrite(queryClient, ownerId);
    },
    [queryClient, removeRecipeMutation]
  );

  return {
    addRecipe,
    removeRecipe,
    updateRecipe,
  };
}
