import { unitOptions } from "./utils";

export type Ingredient = {
  name: string;
  amount: number;
  unit: keyof typeof unitOptions;
  optional?: boolean;
  notes?: string;
};

export type RecipeStep = {
  description: string;
};

/** Fields persisted on `recipes/{id}` (no UI-only keys like optional/notes). */
export type RecipeIngredientDoc = {
  name: string;
  amount: number;
  unit: keyof typeof unitOptions;
};

export type RecipeStepDoc = {
  description: string;
};

export type Recipe = {
  id: string;
  ownerId?: string;
  name: string;
  nameLower?: string;
  tags: string[];
  pictureUrl?: string;
  ingredients: Ingredient[];
  steps: RecipeStep[];
  prepTime?: number;
  cookTime?: number;
  servings?: number;
};

export type RecipeDoc = {
  id: string;
  ownerId: string;
  name: string;
  nameLower: string;
  /** Prefix tokens for multi-field search (name, tags, ingredients, steps). */
  searchPrefixes: string[];
  tags: string[];
  pictureUrl?: string;
  ingredients: RecipeIngredientDoc[];
  steps: RecipeStepDoc[];
  prepTime?: number;
  cookTime?: number;
  servings?: number;
};
