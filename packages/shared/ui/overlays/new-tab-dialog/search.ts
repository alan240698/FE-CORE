import { foldSearchText, includesEveryWord, toSearchWords } from "../search-text";
import type { ActionResult, NewTabArea, NewTabPage, PageResult, Section } from "./types";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const ACTIONS_SHOWN = 12;

const PAGE_PREFIX = "page:";
const ACTION_PREFIX = "action:";

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

export const isAvailable = (page: NewTabPage) => page.available !== false;

// Ids are encoded so one holding ":" can't be confused with the separator.
export const pageKey = (pageId: string) => `${PAGE_PREFIX}${encodeURIComponent(pageId)}`;

export const actionKey = (pageId: string, actionName: string) =>
  `${ACTION_PREFIX}${encodeURIComponent(pageId)}:${actionName}`;

export const pageIdOfKey = (key: string) => {
  if (key.startsWith(PAGE_PREFIX)) {
    return decodeURIComponent(key.slice(PAGE_PREFIX.length));
  }

  if (key.startsWith(ACTION_PREFIX)) {
    const rest = key.slice(ACTION_PREFIX.length);
    const separator = rest.indexOf(":");

    return decodeURIComponent(separator === -1 ? rest : rest.slice(0, separator));
  }

  return "";
};

interface FoldedPage {
  title: string;
  keywords: string;
  searchable: string;
  actions: Map<string, string>;
}

// Folded once per page object, not on every keystroke.
const foldedByPage = new WeakMap<NewTabPage, FoldedPage>();

function getFoldedPage(page: NewTabPage): FoldedPage {
  let folded = foldedByPage.get(page);

  if (!folded) {
    const title = foldSearchText(page.label);
    const keywords = foldSearchText((page.keywords ?? []).join(" "));

    folded = {
      title,
      keywords,
      searchable: `${title} ${keywords} ${foldSearchText(page.description)}`,
      actions: new Map((page.actions ?? []).map((name) => [name, foldSearchText(name)])),
    };
    foldedByPage.set(page, folded);
  }

  return folded;
}

/** Ranks a page by title, keywords and description. */
function rankPage(folded: FoldedPage, query: string, words: string[]): PageResult["tier"] | null {
  if (!includesEveryWord(folded.searchable, words)) {
    return null;
  }

  if (folded.title === query) return 0;
  if (folded.title.includes(query)) return 1;
  if (includesEveryWord(folded.keywords, words)) return 2;

  return 3;
}

/** Ranks an action independently from its owning page. */
function rankAction(text: string, query: string, words: string[]): ActionResult["tier"] | null {
  if (!includesEveryWord(text, words)) {
    return null;
  }

  if (text === query) return 0;
  if (text.includes(query)) return 1;

  return 2;
}

/** Searches pages and actions across all listed areas. */
export function searchPages(
  areas: NewTabArea[],
  query: string,
  isListed: (page: NewTabPage) => boolean,
) {
  const words = toSearchWords(query);
  // Whole-phrase form for the exact/contains tiers.
  const normalized = words.join(" ");

  if (words.length === 0) {
    return {
      pages: [] as PageResult[],
      actions: [] as ActionResult[],
    };
  }

  const pages: PageResult[] = [];
  const actions: ActionResult[] = [];

  for (const area of areas) {
    for (const page of area.pages) {
      if (!isListed(page)) continue;

      const folded = getFoldedPage(page);
      const pageTier = rankPage(folded, normalized, words);

      if (pageTier !== null) {
        pages.push({
          page,
          area,
          tier: pageTier,
        });
      }

      for (const actionName of page.actions ?? []) {
        const actionTier = rankAction(
          folded.actions.get(actionName) ?? foldSearchText(actionName),
          normalized,
          words,
        );

        if (actionTier !== null) {
          actions.push({
            page,
            area,
            actionName,
            tier: actionTier,
          });
        }
      }
    }
  }

  pages.sort((a, b) => a.tier - b.tier || a.page.label.localeCompare(b.page.label));

  actions.sort((a, b) => a.tier - b.tier || a.actionName.localeCompare(b.actionName));

  return {
    pages,
    actions: actions.slice(0, ACTIONS_SHOWN),
  };
}

/** Groups pages while preserving their original order. */
export function groupPages(pages: NewTabPage[]): Section[] {
  const sections: Section[] = [];
  const byGroupId = new Map<string, Section>();

  for (const page of pages) {
    const existing = page.group ? byGroupId.get(page.group.id) : undefined;

    if (existing) {
      existing.pages.push(page);
      continue;
    }

    const section: Section = {
      group: page.group,
      pages: [page],
    };

    sections.push(section);

    if (page.group) {
      byGroupId.set(page.group.id, section);
    }
  }

  return sections;
}
