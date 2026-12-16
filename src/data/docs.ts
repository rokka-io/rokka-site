import { getCollection, render, type CollectionEntry } from 'astro:content';
import { byFilename } from '../content.config';

export type DocType = 'guides' | 'references' | 'demos';

/** The permalinks Sculpin produced: `documentation/<type>/:slug_title.html`. */
export function docUrl(type: DocType, slug: string): string {
  return `/documentation/${type}/${slug}.html`;
}

/** Collection entries in the published order (natural sort on the 00-/05-/10- filename prefix). */
export async function docEntries(type: DocType): Promise<CollectionEntry<DocType>[]> {
  return (await getCollection(type)).sort(byFilename);
}

/**
 * The redirect map for sections moved out of `entry` (its `moved_to` front
 * matter): `{ id: '/documentation/<type>/<new>.html#id' }` for every heading
 * id of the target pages that `entry` itself no longer has.
 *
 * URL fragments never reach S3/CloudFront, so a moved section cannot be
 * redirected server side; DocLayout ships this map with a tiny script that
 * follows it in the browser. Computed from the target pages' headings rather
 * than listed by hand, so h4s and percent-encoded ids cannot be missed.
 */
export async function movedAnchors(
  type: DocType,
  entry: CollectionEntry<DocType>,
  ownIds: string[]
): Promise<Record<string, string>> {
  const targets = entry.data.moved_to ?? [];
  if (targets.length === 0) return {};
  const all = await getCollection(type);
  const own = new Set(ownIds);
  const map: Record<string, string> = {};
  for (const slug of targets) {
    const target = all.find((e) => e.data.slug === slug);
    if (!target) throw new Error(`${entry.data.slug}: moved_to names unknown ${type} page "${slug}"`);
    for (const { slug: id } of (await render(target)).headings) {
      if (!own.has(id) && !(id in map)) map[id] = `${docUrl(type, slug)}#${id}`;
    }
  }
  return map;
}

/** The `{url, title}` shape the sidebar and demo-strip partials iterate over. */
export async function docLinks(type: DocType): Promise<{ url: string; title: string }[]> {
  const entries = await docEntries(type);
  return entries.map((entry) => ({ url: docUrl(type, entry.data.slug), title: entry.data.title }));
}
