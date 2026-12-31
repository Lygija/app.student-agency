import { z } from 'zod';
import { Slug } from '@/data/schemas';

/**
 * Stage 5 offline contract spike. Not a repository adapter; not used by the app.
 * A future approved server projection would supply these public catalog fields only.
 * Preserve canonical state and never infer requirements from absent values.
 */
const CanonicalStatus = z.enum(['recruiting', 'coming_soon', 'paused', 'closed']);
const CatalogRow = z.object({
  code: z.string().regex(/^[a-z0-9_-]{2,64}$/),
  name: z.string().trim().min(1).max(120),
  recruitment_status: CanonicalStatus,
  is_active: z.boolean(),
  suggest_only_on_request: z.boolean(),
}).strict();

export type CatalogCandidate = {
  code: string;
  slug: string;
  title: string;
  status: z.infer<typeof CanonicalStatus>;
  active: boolean;
  requestOnly: boolean;
  /** Recruitment gate only; not a claim that the person is eligible. */
  enrollmentOpen: boolean;
};

/** Reject malformed/extra fields and collisions; never drop rows silently. */
export function parseCatalogCandidates(payload: unknown): CatalogCandidate[] {
  const validated = z.array(CatalogRow).safeParse(payload);
  if (!validated.success) throw new Error('Invalid catalog projection');
  const seen = new Set<string>();
  return validated.data.map((row) => {
    const slug = row.code.replace(/_/g, '-');
    if (!Slug.safeParse(slug).success || seen.has(slug)) {
      throw new Error('Invalid or duplicate catalog slug');
    }
    seen.add(slug);
    return {
      code: row.code,
      slug,
      title: row.name,
      status: row.recruitment_status,
      active: row.is_active,
      requestOnly: row.suggest_only_on_request,
      enrollmentOpen: row.is_active && row.recruitment_status === 'recruiting',
    };
  });
}
