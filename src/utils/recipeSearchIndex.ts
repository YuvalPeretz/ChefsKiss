import type { Recipe } from "./types";

const MAX_CHARS_PER_TOKEN = 28;
const MAX_PREFIXES_PER_DOC = 450;

export function normalizeForSearch(value: string) {
  return value.trim().toLowerCase();
}

/** Strip punctuation; keep letters (incl. Hebrew) and digits. */
function stripToken(raw: string) {
  return normalizeForSearch(raw).replace(/[^\p{L}\p{N}]+/gu, "");
}

function tokenize(text: string): string[] {
  const n = normalizeForSearch(text);
  if (!n) return [];
  return n
    .split(/\s+/)
    .map((t) => stripToken(t))
    .filter((t) => t.length > 0);
}

function addPrefixesForToken(token: string, into: Set<string>) {
  const t = token.slice(0, MAX_CHARS_PER_TOKEN);
  for (let i = 1; i <= t.length; i++) {
    into.add(t.slice(0, i));
    if (into.size >= MAX_PREFIXES_PER_DOC) return;
  }
}

/**
 * Firestore-friendly search index: every string is a prefix of some word in
 * name / tags / ingredients / steps. Queries use array-contains with the typed
 * prefix (true "starts with" per token, not full-text fuzzy).
 */
export function buildSearchPrefixes(
  recipe: Pick<Recipe, "name" | "tags" | "ingredients" | "steps">
): string[] {
  const into = new Set<string>();

  const bump = (token: string) => {
    if (!token || into.size >= MAX_PREFIXES_PER_DOC) return;
    addPrefixesForToken(token, into);
  };

  for (const w of tokenize(recipe.name || "")) {
    bump(w);
    if (into.size >= MAX_PREFIXES_PER_DOC) break;
  }

  for (const tag of recipe.tags || []) {
    if (typeof tag !== "string") continue;
    const whole = stripToken(tag);
    if (whole) bump(whole);
    for (const w of tokenize(tag)) {
      bump(w);
      if (into.size >= MAX_PREFIXES_PER_DOC) break;
    }
    if (into.size >= MAX_PREFIXES_PER_DOC) break;
  }

  for (const ing of recipe.ingredients || []) {
    const name = typeof ing?.name === "string" ? ing.name : "";
    for (const w of tokenize(name)) {
      bump(w);
      if (into.size >= MAX_PREFIXES_PER_DOC) break;
    }
    if (into.size >= MAX_PREFIXES_PER_DOC) break;
  }

  for (const s of recipe.steps || []) {
    const d = typeof s?.description === "string" ? s.description : "";
    if (d.length > 280) continue;
    for (const w of tokenize(d)) {
      bump(w);
      if (into.size >= MAX_PREFIXES_PER_DOC) break;
    }
    if (into.size >= MAX_PREFIXES_PER_DOC) break;
  }

  return Array.from(into);
}

export function rankRecipeForQuery(recipe: Recipe, q: string): number {
  const nl = recipe.nameLower ?? normalizeForSearch(recipe.name);
  if (nl.startsWith(q)) return 0;
  if (nl.includes(q)) return 1;
  const tags = (recipe.tags || []).map((t) => normalizeForSearch(t));
  if (tags.some((t) => t.startsWith(q) || t.includes(q))) return 2;
  if ((recipe.ingredients || []).some((i) => normalizeForSearch(i.name).includes(q))) return 3;
  if ((recipe.steps || []).some((s) => normalizeForSearch(s.description).includes(q))) return 4;
  return 5;
}
