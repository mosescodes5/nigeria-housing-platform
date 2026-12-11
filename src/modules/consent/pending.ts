export const REQUIRED_CONSENTS = [
  { slug: "terms-and-conditions", kind: "TERMS", label: "Terms and Conditions" },
  { slug: "privacy-policy", kind: "PRIVACY_NOTICE", label: "Privacy Policy" },
] as const;

export type RequiredKind = (typeof REQUIRED_CONSENTS)[number]["kind"];

export interface PublishedVersion {
  id: string;
  version: number;
  title: string;
}

export interface PendingConsent {
  slug: string;
  kind: RequiredKind;
  label: string;
  versionId: string;
  version: number;
}

/** Re-consent is needed when a newer version is published than the one the person last accepted. */
export function pendingConsents(
  latestBySlug: ReadonlyMap<string, PublishedVersion>,
  acceptedVersionIds: ReadonlySet<string>,
): PendingConsent[] {
  const out: PendingConsent[] = [];
  for (const r of REQUIRED_CONSENTS) {
    const latest = latestBySlug.get(r.slug);
    if (latest && !acceptedVersionIds.has(latest.id)) {
      out.push({
        slug: r.slug,
        kind: r.kind,
        label: r.label,
        versionId: latest.id,
        version: latest.version,
      });
    }
  }
  return out;
}
