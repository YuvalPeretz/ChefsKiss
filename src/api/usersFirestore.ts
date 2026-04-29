import { collection, doc, getDoc, getDocs, limit, query, where, type Firestore } from "firebase/firestore";
import type { ProfileSocialLink, PublicUserProfile } from "../utils/auth.types";

export type UserSearchResult = {
  uid: string;
  displayName: string | null;
};

function parseSocialLinks(raw: unknown): ProfileSocialLink[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: ProfileSocialLink[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const label = typeof row.label === "string" ? row.label.trim() : "";
    const url = typeof row.url === "string" ? row.url.trim() : "";
    if (!label || !url) continue;
    out.push({ label, url });
    if (out.length >= 8) break;
  }
  return out.length ? out : undefined;
}

function parseStringArray(raw: unknown, max = 24): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out = raw.filter((x): x is string => typeof x === "string").map((s) => s.trim()).filter(Boolean);
  if (!out.length) return undefined;
  return out.slice(0, max);
}

function docToPublicUserProfile(data: Record<string, unknown>): PublicUserProfile {
  const displayName =
    typeof data.displayName === "string" || data.displayName === null ? data.displayName : null;
  const avatarUrl =
    typeof data.avatarUrl === "string" && data.avatarUrl.length > 0 ? data.avatarUrl : null;
  const tagline = typeof data.tagline === "string" && data.tagline.trim() ? data.tagline.trim() : null;
  const about = typeof data.about === "string" && data.about.trim() ? data.about.trim() : null;
  const websiteUrl =
    typeof data.websiteUrl === "string" && data.websiteUrl.trim() ? data.websiteUrl.trim() : null;

  return {
    displayName,
    avatarUrl,
    tagline,
    about,
    websiteUrl,
    socialLinks: parseSocialLinks(data.socialLinks),
    focusTags: parseStringArray(data.focusTags, 24),
    alsoKnownAs: parseStringArray(data.alsoKnownAs, 16),
  };
}

export async function fetchPublicUserProfile(db: Firestore, uid: string): Promise<PublicUserProfile> {
  try {
    const snap = await getDoc(doc(db, "users", uid));
    if (!snap.exists()) {
      return { displayName: null };
    }
    const data = snap.data() as Record<string, unknown>;
    return docToPublicUserProfile(data);
  } catch {
    return { displayName: null };
  }
}

export async function searchUsersByProfilePrefix(
  db: Firestore,
  prefix: string,
  maxResults = 5
): Promise<UserSearchResult[]> {
  const qText = prefix.trim().toLowerCase();
  if (!qText) return [];

  const usersCol = collection(db, "users");
  const fetchCap = Math.max(maxResults * 4, 20);

  const nameRangeQuery = query(
    usersCol,
    where("displayNameLower", ">=", qText),
    where("displayNameLower", "<=", `${qText}\uf8ff`),
    limit(fetchCap)
  );

  const prefixQuery = query(
    usersCol,
    where("searchPrefixes", "array-contains", qText),
    limit(fetchCap)
  );

  const [nameSnaps, prefixSnaps] = await Promise.all([getDocs(nameRangeQuery), getDocs(prefixQuery)]);

  const byId = new Map<string, UserSearchResult>();

  const addSnap = (snap: (typeof nameSnaps.docs)[0]) => {
    const data = snap.data() as Record<string, unknown>;
    const displayName =
      typeof data.displayName === "string" || data.displayName === null ? data.displayName : null;
    byId.set(snap.id, { uid: snap.id, displayName });
  };

  for (const snap of nameSnaps.docs) addSnap(snap);
  for (const snap of prefixSnaps.docs) addSnap(snap);

  return Array.from(byId.values())
    .sort((a, b) => {
      const la = (a.displayName || a.uid).toLowerCase();
      const lb = (b.displayName || b.uid).toLowerCase();
      return la.localeCompare(lb, "he");
    })
    .slice(0, maxResults);
}
