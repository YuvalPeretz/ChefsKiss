export type AuthProviderType = 'Google' | 'PhoneNumber' | 'Anonymous' | 'default';

export interface User {
  uuid: string;
  name: string | null;
  email?: string;
  phone?: string;
  isAnonymous: boolean;
  providerType: AuthProviderType;
  recipes: string[]; // IDs of recipes created by the user (legacy/optional)
  roles?: string[];
}

export type ProfileSocialLink = {
  label: string;
  url: string;
};

export type UserProfileDoc = {
  displayName: string | null;
  displayNameLower: string;
  /** Prefix index for profile search (array-contains); maintained on profile save. */
  searchPrefixes?: string[];
  roles?: string[];
  avatarUrl?: string | null;
  tagline?: string | null;
  about?: string | null;
  websiteUrl?: string | null;
  socialLinks?: ProfileSocialLink[];
  focusTags?: string[];
  /** Extra searchable nicknames / transliterations. */
  alsoKnownAs?: string[];
};

/** Public fields exposed for channel / landing (Firestore `users/{uid}` reads). */
export type PublicUserProfile = {
  displayName: string | null;
  avatarUrl?: string | null;
  tagline?: string | null;
  about?: string | null;
  websiteUrl?: string | null;
  socialLinks?: ProfileSocialLink[];
  focusTags?: string[];
  alsoKnownAs?: string[];
};
