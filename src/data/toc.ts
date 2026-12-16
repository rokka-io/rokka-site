/**
 * The table-of-contents tree shared by the in-page ToC (Toc.astro) and the
 * "on this page" list in the documentation sidebar (ArticleList.astro).
 *
 * h2 and h3 only -- the rule src/SculpinTools/AddLinksToId.php applied
 * (`$level < 3 && $level >= 1` against `depth - 1`) -- with each run of h3s
 * grouped under the h2 before it. An h3 before any h2 becomes a top-level node.
 */
export interface Heading {
  depth: number;
  slug: string;
  text: string;
}

export interface TocNode {
  heading: Heading;
  children: Heading[];
}

export function tocTree(headings: Heading[]): TocNode[] {
  const tree: TocNode[] = [];
  for (const heading of headings) {
    if (heading.depth !== 2 && heading.depth !== 3) continue;
    if (heading.depth === 2 || tree.length === 0) {
      tree.push({ heading, children: [] });
    } else {
      tree[tree.length - 1].children.push(heading);
    }
  }
  return tree;
}
