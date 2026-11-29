/**
 * Turbo Vault — system categories (Ramone directive 2026-11-28).
 * Every kind of business asset he named has a home here; owners can add
 * custom categories on top (stored per company). `secretKinds` marks the
 * categories whose items normally carry an encrypted secret.
 */
export const VAULT_SYSTEM_CATEGORIES = [
  { slug: 'platforms', name: 'Platforms', description: 'The Top Speed platforms and OS surfaces, with their admin doors.', secretKinds: false },
  { slug: 'apps', name: 'Apps', description: 'Mobile and web apps — Expo projects, bundle IDs, store listings.', secretKinds: false },
  { slug: 'websites', name: 'Websites', description: 'Public websites and where they are hosted.', secretKinds: false },
  { slug: 'landing-pages', name: 'Landing & City Pages', description: 'Landing pages and city pages across the fleet.', secretKinds: false },
  { slug: 'domains', name: 'Domain Names', description: 'Domains, registrars, and renewal dates.', secretKinds: false },
  { slug: 'accounts-passwords', name: 'Accounts & Passwords', description: 'Usernames and passwords for every business account.', secretKinds: true },
  { slug: 'passcodes', name: 'Passcodes', description: 'PINs, gate codes, device passcodes, and safe combinations.', secretKinds: true },
  { slug: 'api-keys', name: 'API Keys', description: 'API keys and tokens for every connected service.', secretKinds: true },
  { slug: 'emails', name: 'Email Addresses', description: 'Business email addresses and what each one is used for.', secretKinds: false },
  { slug: 'phones', name: 'Phone Numbers', description: 'Business phone numbers, lines, and carriers.', secretKinds: false },
  { slug: 'addresses', name: 'Business Addresses', description: 'Business, mailing, and service addresses.', secretKinds: false },
  { slug: 'tax-legal', name: 'Tax ID, Licenses & Certifications', description: 'Tax ID, business licenses, and certifications with expiry dates.', secretKinds: true },
  { slug: 'documents', name: 'Documents & PDFs', description: 'Business documents and PDFs, stored encrypted.', secretKinds: false },
  { slug: 'code-files', name: 'Code Files', description: 'Important code files, repos, and where they live.', secretKinds: false },
  { slug: 'tech-packs', name: 'Tech Packs', description: 'Tech packs and platform version packs.', secretKinds: false },
  { slug: 'custom', name: 'Everything Else', description: 'Anything that does not fit the categories above.', secretKinds: false },
];

export function isVaultCategorySlug(slug, customSlugs = []) {
  return VAULT_SYSTEM_CATEGORIES.some((c) => c.slug === slug) || customSlugs.includes(slug);
}
