import type { ActionResult, NewTabArea, NewTabPage, PageResult, Section } from "./types";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const ACTIONS_SHOWN = 12;

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

export const isAvailable = (page: NewTabPage) => page.available !== false;

export const pageKey = (pageId: string) => `page:${pageId}`;

export const actionKey = (pageId: string, actionName: string) => `action:${pageId}:${actionName}`;

export const pageIdOfKey = (key: string) => {
  if (key.startsWith("page:")) {
    return key.slice("page:".length);
  }

  if (key.startsWith("action:")) {
    const actionSeparator = key.indexOf(":", "action:".length);

    return actionSeparator === -1
      ? key.slice("action:".length)
      : key.slice("action:".length, actionSeparator);
  }

  return "";
};

/** Ranks a page by title, keywords and description. */
function rankPage(page: NewTabPage, query: string, words: string[]): PageResult["tier"] | null {
  const title = page.label.toLowerCase();
  const keywordText = (page.keywords ?? []).join(" ").toLowerCase();
  const descText = page.description.toLowerCase();

  const searchableText = `${title} ${keywordText} ${descText}`;

  if (!words.every((word) => searchableText.includes(word))) {
    return null;
  }

  if (title === query) return 0;
  if (title.includes(query)) return 1;
  if (words.every((word) => keywordText.includes(word))) return 2;

  return 3;
}

/** Ranks an action independently from its owning page. */
function rankAction(
  actionName: string,
  query: string,
  words: string[],
): ActionResult["tier"] | null {
  const text = actionName.toLowerCase();

  if (!words.every((word) => text.includes(word))) {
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
  const normalized = query.trim().toLowerCase();
  const words = normalized.split(/\s+/).filter(Boolean);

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

      const pageTier = rankPage(page, normalized, words);

      if (pageTier !== null) {
        pages.push({
          page,
          area,
          tier: pageTier,
        });
      }

      for (const actionName of page.actions ?? []) {
        const actionTier = rankAction(actionName, normalized, words);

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
