import { normalizeForSearch } from "./recipeSearchIndex";

const MAX_CHARS_PER_TOKEN = 28;
const MAX_PREFIXES_PER_USER = 220;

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
    if (into.size >= MAX_PREFIXES_PER_USER) return;
  }
}

function bump(token: string, into: Set<string>) {
  if (!token || into.size >= MAX_PREFIXES_PER_USER) return;
  addPrefixesForToken(token, into);
}

export type UserProfileSearchSource = {
  displayName: string | null | undefined;
  tagline?: string | null | undefined;
  about?: string | null | undefined;
  focusTags?: string[] | null | undefined;
  alsoKnownAs?: string[] | null | undefined;
  websiteUrl?: string | null | undefined;
  socialLinks?: { label?: string; url?: string }[] | null | undefined;
};

/**
 * Prefix tokens for Firestore array-contains queries (same pattern as recipes).
 */
export function buildUserProfileSearchPrefixes(source: UserProfileSearchSource): string[] {
  const into = new Set<string>();

  for (const w of tokenize(source.displayName || "")) {
    bump(w, into);
    if (into.size >= MAX_PREFIXES_PER_USER) return Array.from(into);
  }

  for (const w of tokenize(source.tagline || "")) {
    bump(w, into);
    if (into.size >= MAX_PREFIXES_PER_USER) break;
  }

  const about = source.about || "";
  const aboutChunk = about.length > 600 ? about.slice(0, 600) : about;
  for (const w of tokenize(aboutChunk)) {
    bump(w, into);
    if (into.size >= MAX_PREFIXES_PER_USER) break;
  }

  for (const tag of source.focusTags || []) {
    if (typeof tag !== "string") continue;
    const whole = stripToken(tag);
    if (whole) bump(whole, into);
    for (const w of tokenize(tag)) {
      bump(w, into);
      if (into.size >= MAX_PREFIXES_PER_USER) break;
    }
    if (into.size >= MAX_PREFIXES_PER_USER) break;
  }

  for (const aka of source.alsoKnownAs || []) {
    if (typeof aka !== "string") continue;
    const whole = stripToken(aka);
    if (whole) bump(whole, into);
    for (const w of tokenize(aka)) {
      bump(w, into);
      if (into.size >= MAX_PREFIXES_PER_USER) break;
    }
    if (into.size >= MAX_PREFIXES_PER_USER) break;
  }

  if (typeof source.websiteUrl === "string" && source.websiteUrl.length > 0) {
    for (const w of tokenize(source.websiteUrl.replace(/^https?:\/\//i, ""))) {
      bump(w, into);
      if (into.size >= MAX_PREFIXES_PER_USER) break;
    }
  }

  for (const link of source.socialLinks || []) {
    const label = typeof link?.label === "string" ? link.label : "";
    for (const w of tokenize(label)) {
      bump(w, into);
      if (into.size >= MAX_PREFIXES_PER_USER) break;
    }
  }

  return Array.from(into);
}
