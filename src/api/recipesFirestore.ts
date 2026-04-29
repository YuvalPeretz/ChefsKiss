import {
  collection,
  getDocs,
  limit,
  query,
  where,
  type Firestore,
} from "firebase/firestore";
import {
  buildSearchPrefixes,
  normalizeForSearch,
  rankRecipeForQuery,
} from "../utils/recipeSearchIndex";
import { isValidUnit } from "../utils/utils";
import type { Ingredient, Recipe, RecipeDoc, RecipeStep } from "../utils/types";

const collectionName = "recipes";

/** Coerce to integer for Firestore int64-friendly scalars (amounts, times, servings). */
function toInt(n: unknown): number | undefined {
  if (n == null || n === "") return undefined;
  const x = typeof n === "number" ? n : Number(n);
  if (!Number.isFinite(x)) return undefined;
  return Math.trunc(x);
}

export function recipeToFirestorePayload(
  recipe: Recipe,
  meta: { id: string; ownerId: string; nameLower: string }
): RecipeDoc {
  const ingredients = (recipe.ingredients || []).map((ing) => {
    const unit = isValidUnit(ing.unit) ? ing.unit : "g";
    const amount = toInt(ing.amount) ?? 0;
    const name = typeof ing.name === "string" ? ing.name : "";
    return { name, amount, unit };
  });

  const steps = (recipe.steps || [])
    .map((s) => {
      const description = typeof s?.description === "string" ? s.description.trim() : "";
      return { description };
    })
    .filter((s) => s.description.length > 0);

  const prepTime = toInt(recipe.prepTime);
  const cookTime = toInt(recipe.cookTime);
  const servings = toInt(recipe.servings);

  const payload: RecipeDoc = {
    id: meta.id,
    ownerId: meta.ownerId,
    name: recipe.name,
    nameLower: meta.nameLower,
    searchPrefixes: buildSearchPrefixes(recipe),
    tags: (recipe.tags || []).filter((t): t is string => typeof t === "string"),
    ingredients,
    steps,
  };

  if (typeof recipe.pictureUrl === "string" && recipe.pictureUrl.length > 0) {
    payload.pictureUrl = recipe.pictureUrl;
  }
  if (prepTime !== undefined) payload.prepTime = prepTime;
  if (cookTime !== undefined) payload.cookTime = cookTime;
  if (servings !== undefined) payload.servings = servings;

  return payload;
}

function normalizeIngredientFromFirestore(raw: unknown): Ingredient {
  const row = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const unit = isValidUnit(row.unit) ? row.unit : "g";
  const amount = toInt(row.amount) ?? 0;
  const name = typeof row.name === "string" ? row.name : "";
  return { name, amount, unit };
}

function normalizeStepFromFirestore(raw: unknown): RecipeStep {
  const row = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const description = typeof row.description === "string" ? row.description : "";
  return { description };
}

function docToRecipe(id: string, raw: unknown): Recipe | null {
  if (!raw || typeof raw !== "object") return null;
  const docRow = raw as Record<string, unknown>;

  if (typeof docRow.name !== "string" || typeof docRow.ownerId !== "string") return null;

  const ingredients = Array.isArray(docRow.ingredients)
    ? docRow.ingredients.map(normalizeIngredientFromFirestore)
    : [];
  const steps = Array.isArray(docRow.steps) ? docRow.steps.map(normalizeStepFromFirestore) : [];

  const recipe: Recipe = {
    id: typeof docRow.id === "string" ? docRow.id : id,
    ownerId: docRow.ownerId,
    name: docRow.name,
    nameLower:
      typeof docRow.nameLower === "string" ? docRow.nameLower : normalizeForSearch(docRow.name),
    tags: Array.isArray(docRow.tags)
      ? docRow.tags.filter((t): t is string => typeof t === "string")
      : [],
    ingredients,
    steps,
  };

  if (typeof docRow.pictureUrl === "string") recipe.pictureUrl = docRow.pictureUrl;
  const prepTime = toInt(docRow.prepTime);
  const cookTime = toInt(docRow.cookTime);
  const servings = toInt(docRow.servings);
  if (prepTime !== undefined) recipe.prepTime = prepTime;
  if (cookTime !== undefined) recipe.cookTime = cookTime;
  if (servings !== undefined) recipe.servings = servings;

  return recipe;
}

export async function fetchRecipesByOwner(db: Firestore, ownerId: string): Promise<Recipe[]> {
  try {
    const recipesCollection = collection(db, collectionName);
    const q = query(recipesCollection, where("ownerId", "==", ownerId));
    const snaps = await getDocs(q);
    return snaps.docs.map((snap) => docToRecipe(snap.id, snap.data())).filter(Boolean) as Recipe[];
  } catch (error) {
    console.log(error);
    return [];
  }
}

export async function searchRecipesByNamePrefix(
  db: Firestore,
  prefix: string,
  maxResults = 5
): Promise<Recipe[]> {
  const qText = normalizeForSearch(prefix);
  if (!qText) return [];

  try {
    const recipesCollection = collection(db, collectionName);
    const fetchCap = Math.max(maxResults * 4, 20);

    const nameRangeQuery = query(
      recipesCollection,
      where("nameLower", ">=", qText),
      where("nameLower", "<=", `${qText}\uf8ff`),
      limit(fetchCap)
    );

    const prefixQuery = query(
      recipesCollection,
      where("searchPrefixes", "array-contains", qText),
      limit(fetchCap)
    );

    const [nameSnaps, prefixSnaps] = await Promise.all([getDocs(nameRangeQuery), getDocs(prefixQuery)]);

    const byId = new Map<string, Recipe>();
    for (const snap of nameSnaps.docs) {
      const r = docToRecipe(snap.id, snap.data());
      if (r?.ownerId) byId.set(r.id, r);
    }
    for (const snap of prefixSnaps.docs) {
      const r = docToRecipe(snap.id, snap.data());
      if (r?.ownerId) byId.set(r.id, r);
    }

    const merged = Array.from(byId.values()).sort((a, b) => {
      const ra = rankRecipeForQuery(a, qText);
      const rb = rankRecipeForQuery(b, qText);
      if (ra !== rb) return ra - rb;
      return (a.nameLower ?? a.name).localeCompare(b.nameLower ?? b.name, "he");
    });

    return merged.slice(0, maxResults);
  } catch (error) {
    console.log(error);
    return [];
  }
}
