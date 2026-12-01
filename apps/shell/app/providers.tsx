"use client";

import { House, LayoutGrid, Ticket } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { StoreProvider } from "@archetype/core";
import { LocaleProvider } from "@archetype/i18n";
import type { Locale } from "@archetype/i18n";
import {
  AppFrame,
  AppHeader,
  AppSidebar,
  Breadcrumb,
  LanguageSwitcher,
  NotificationsMenu,
  PageBody,
  ProductSwitcher,
  ShellSidebar,
  SidebarAccount,
  SidebarPinned,
  SidebarRecents,
  SidebarSearch,
  TabStrip,
  useWorkspaceTabs,
} from "@archetype/shared";
import type { CommandPaletteItem, NewTabArea, TabStripAction } from "@archetype/shared";

// Both are modals only mounted once the user actually opens them (the "+" button, the
// quick-search trigger) - a real candidate for next/dynamic per
// .claude/rules/components-and-hooks.md #9, which names "a modal" directly. Neither
// needs SSR (they're pure client overlays, opened by a click).
const CommandPalette = dynamic(
  () => import("@archetype/shared").then((mod) => mod.CommandPalette),
  {
    ssr: false,
  },
);
const NewTabDialog = dynamic(() => import("@archetype/shared").then((mod) => mod.NewTabDialog), {
  ssr: false,
});

/**
 * This file MUST be a separate "use client" module instead of composing the layout
 * directly in layout.tsx - same reasoning as apps/it-ticket/app/providers.tsx's own
 * doc comment (a Server Component cannot pass a function prop to a Client Component,
 * and this layout now has real client state: useWorkspaceTabs, the command palette/
 * new-tab dialog's open state, AppFrame's mobile drawer).
 *
 * Every visible string is a flat key in messages/{en,vi}.ts; the per-item/per-count
 * labels the layout components need are built here as small closures over those flat
 * strings (createMessages() requires a plain Record<string, string>, so a formatter
 * function itself cannot live in the messages file - see messages/en.ts's own comment).
 */
export interface ShellMessages {
  brandName: string;
  productName: string;
  navHome: string;
  navItTicket: string;
  userGuest: string;
  settingsLabel: string;
  notificationsLabel: string;
  languageLabel: string;
  newTabLabel: string;
  openNavigationLabel: string;
  productsMenuLabel: string;
  productAriaLabelPrefix: string;
  quickSearchLabel: string;
  quickSearchPlaceholder: string;
  searchFieldLabel: string;
  resultsLabel: string;
  paletteEmptyMessage: string;
  escapeHint: string;
  tabsAriaLabel: string;
  scrollTabsLeftLabel: string;
  scrollTabsRightLabel: string;
  closeTabPrefix: string;
  breadcrumbAriaLabel: string;
  backLabel: string;
  forwardLabel: string;
  unreadSuffix: string;
  markAllReadLabel: string;
  unreadDotLabel: string;
  pinnedHeading: string;
  pinnedSectionAriaLabel: string;
  pinnedEmptyMessage: string;
  pinnedEditLabel: string;
  pinnedDoneEditingLabel: string;
  pinnedMoveUpPrefix: string;
  pinnedMoveDownPrefix: string;
  pinnedUnpinPrefix: string;
  recentsLabel: string;
  pinToSidebarLabel: string;
  unpinFromSidebarLabel: string;
  newTabDialogAriaLabel: string;
  newTabSearchPlaceholder: string;
  areasLabel: string;
  pagesAriaLabel: string;
  noMatchesPrefix: string;
  noPagesInAreaMessage: string;
  pagesHeadingPrefix: string;
  actionsHeadingPrefix: string;
  plannedLabel: string;
  openInNewTabLabel: string;
  keyCapabilitiesHeading: string;
  plannedCapabilitiesHeading: string;
  moreCapabilitiesPrefix: string;
  viewAllActionsPrefix: string;
  hideActionsLabel: string;
  closeLabel: string;
  openAPageTitle: string;
  sidebarAriaLabel: string;
  homePageDescription: string;
  itTicketPageDescription: string;
}

type PageId = "home" | "it-ticket";

interface WorkspacePage {
  id: PageId;
  label: string;
  description: string;
  icon: LucideIcon;
  /** Basename-relative to THIS zone (shell has no basePath) when `external` is false. */
  href: string;
  /** `true` for a page served by a different Multi-Zones origin - see
   * AppSidebarNavItem's retired doc comment (now ported into this file) for why this
   * must be a hard navigation (`window.location`), never `router.push()`. */
  external: boolean;
}

/** Always "home" today - shell has exactly one real route. Recompute from
 * `usePathname()` instead the day shell gets a 2nd real page. */
const CURRENT_PAGE_ID: PageId = "home";

export function Providers({
  locale,
  messages: t,
  children,
}: {
  locale: Locale;
  messages: ShellMessages;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [newTabOpen, setNewTabOpen] = useState(false);

  const pages: WorkspacePage[] = [
    {
      id: "home",
      label: t.navHome,
      description: t.homePageDescription,
      icon: House,
      href: "/",
      external: false,
    },
    {
      id: "it-ticket",
      label: t.navItTicket,
      description: t.itTicketPageDescription,
      icon: Ticket,
      href: "/it-ticket",
      external: true,
    },
  ];
  const findPage = (id: string) => pages.find((page) => page.id === id);

  const navigateTo = (page: WorkspacePage) => {
    if (page.external) window.location.href = page.href;
    else router.push(page.href);
  };

  const workspace = useWorkspaceTabs(CURRENT_PAGE_ID);

  // The hook never navigates (see its own doc comment) - closing the active tab
  // moves `activeTabId` to a neighbour without touching the real route, so this
  // effect is what actually gets us there. A real `useEffect` (not done inline during
  // render): `window.location` doesn't exist during this Client Component's
  // server-rendered first pass, and navigating is a side effect either way.
  useEffect(() => {
    if (workspace.activeTabId === CURRENT_PAGE_ID) return;
    const target = findPage(workspace.activeTabId);
    if (target) navigateTo(target);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspace.activeTabId]);

  const tabStripTabs = workspace.tabIds.flatMap((id) => {
    const page = findPage(id);
    return page ? [{ id: page.id, label: page.label, icon: page.icon }] : [];
  });

  const tabContextActions = (tabId: string): TabStripAction[] => {
    const pinned = workspace.pinnedIds.includes(tabId);
    return [
      {
        label: pinned ? t.unpinFromSidebarLabel : t.pinToSidebarLabel,
        onSelect: () => (pinned ? workspace.unpinPage(tabId) : workspace.pinPage(tabId)),
      },
    ];
  };

  const pinnedItems = workspace.pinnedIds.flatMap((id) => {
    const page = findPage(id);
    return page
      ? [
          {
            id: page.id,
            label: page.label,
            icon: page.icon,
            active: page.id === CURRENT_PAGE_ID,
            onSelect: () => navigateTo(page),
          },
        ]
      : [];
  });

  const recentItems = workspace.recentIds.flatMap((id) => {
    const page = findPage(id);
    return page
      ? [
          {
            id: page.id,
            label: page.label,
            active: page.id === CURRENT_PAGE_ID,
            onSelect: () => navigateTo(page),
          },
        ]
      : [];
  });

  const commandPaletteItems: CommandPaletteItem[] = pages.map((page) => ({
    id: page.id,
    label: page.label,
    icon: <page.icon />,
    group: t.pagesAriaLabel,
  }));

  const newTabAreas: NewTabArea[] = [
    {
      id: "core",
      label: t.areasLabel,
      icon: LayoutGrid,
      pages: pages.map((page) => ({
        id: page.id,
        label: page.label,
        description: page.description,
        icon: page.icon,
      })),
    },
  ];

  const currentPage = findPage(CURRENT_PAGE_ID);

  return (
    <LocaleProvider initialLocale={locale}>
      <StoreProvider>
        <AppFrame
          sidebar={
            <AppSidebar
              ariaLabel={t.sidebarAriaLabel}
              header={
                <ProductSwitcher
                  brand={t.brandName}
                  products={pages.map((page) => ({ id: page.id, name: page.label }))}
                  currentId={CURRENT_PAGE_ID}
                  onChange={(id) => {
                    const page = findPage(id);
                    if (page) navigateTo(page);
                  }}
                  menuLabel={t.productsMenuLabel}
                  switcherAriaLabel={(name) => `${t.productAriaLabelPrefix}: ${name}`}
                />
              }
              search={
                <SidebarSearch
                  onOpen={() => setPaletteOpen(true)}
                  labels={{
                    triggerLabel: t.quickSearchLabel,
                    placeholder: t.quickSearchPlaceholder,
                  }}
                />
              }
              account={<SidebarAccount name={t.userGuest} />}
            >
              <ShellSidebar
                ariaLabel={t.pagesAriaLabel}
                sections={[
                  {
                    label: "",
                    items: pages.map((page) => ({
                      label: page.label,
                      icon: <page.icon />,
                      active: page.id === CURRENT_PAGE_ID,
                      onSelect: () => navigateTo(page),
                    })),
                  },
                ]}
              />
              <SidebarPinned
                items={pinnedItems}
                onMove={workspace.movePin}
                onUnpin={workspace.unpinPage}
                labels={{
                  heading: t.pinnedHeading,
                  emptyMessage: t.pinnedEmptyMessage,
                  sectionAriaLabel: t.pinnedSectionAriaLabel,
                  editLabel: t.pinnedEditLabel,
                  doneEditingLabel: t.pinnedDoneEditingLabel,
                  moveUpLabel: (label) => `${t.pinnedMoveUpPrefix}: ${label}`,
                  moveDownLabel: (label) => `${t.pinnedMoveDownPrefix}: ${label}`,
                  unpinLabel: (label) => `${t.pinnedUnpinPrefix}: ${label}`,
                }}
              />
              <SidebarRecents items={recentItems} label={t.recentsLabel} />
            </AppSidebar>
          }
          header={
            <AppHeader
              newTabLabel={t.newTabLabel}
              openNavigationLabel={t.openNavigationLabel}
              onNewTab={() => setNewTabOpen(true)}
              actions={
                <>
                  <LanguageSwitcher ariaLabel={t.languageLabel} />
                  <NotificationsMenu
                    items={[]}
                    labels={{
                      dialogLabel: t.notificationsLabel,
                      bellLabel: t.notificationsLabel,
                      unreadAriaLabel: (count) =>
                        `${t.notificationsLabel}, ${count} ${t.unreadSuffix}`,
                      markAllReadLabel: t.markAllReadLabel,
                      unreadDotLabel: t.unreadDotLabel,
                    }}
                  />
                </>
              }
            >
              <TabStrip
                tabs={tabStripTabs}
                activeId={CURRENT_PAGE_ID}
                onActivate={(id) => {
                  const page = findPage(id);
                  if (page) navigateTo(page);
                }}
                onClose={workspace.closeTab}
                contextActions={tabContextActions}
                ariaLabel={t.tabsAriaLabel}
                scrollLeftLabel={t.scrollTabsLeftLabel}
                scrollRightLabel={t.scrollTabsRightLabel}
                closeTabLabel={(label) => `${t.closeTabPrefix} ${label}`}
              />
            </AppHeader>
          }
          subheader={
            currentPage ? (
              <Breadcrumb
                items={[{ label: t.brandName }, { label: currentPage.label }]}
                ariaLabel={t.breadcrumbAriaLabel}
                backLabel={t.backLabel}
                forwardLabel={t.forwardLabel}
                onBack={() => router.back()}
                onForward={() => router.forward()}
              />
            ) : undefined
          }
          overlays={
            <>
              {paletteOpen ? (
                <CommandPalette
                  open={paletteOpen}
                  onClose={() => setPaletteOpen(false)}
                  items={commandPaletteItems}
                  onSelect={(item) => {
                    const page = findPage(item.id);
                    if (page) navigateTo(page);
                  }}
                  labels={{
                    dialogLabel: t.quickSearchLabel,
                    searchLabel: t.searchFieldLabel,
                    resultsLabel: t.resultsLabel,
                    placeholder: t.quickSearchPlaceholder,
                    emptyMessage: t.paletteEmptyMessage,
                    escapeHint: t.escapeHint,
                  }}
                />
              ) : null}
              {newTabOpen ? (
                <NewTabDialog
                  areas={newTabAreas}
                  initialPageId={CURRENT_PAGE_ID}
                  onOpen={(pageId) => {
                    setNewTabOpen(false);
                    const page = findPage(pageId);
                    if (page) navigateTo(page);
                  }}
                  onClose={() => setNewTabOpen(false)}
                  labels={{
                    dialogAriaLabel: t.newTabDialogAriaLabel,
                    searchAriaLabel: t.searchFieldLabel,
                    searchPlaceholder: t.newTabSearchPlaceholder,
                    escapeHint: t.escapeHint,
                    areasAriaLabel: t.areasLabel,
                    pagesAriaLabel: t.pagesAriaLabel,
                    noMatchesMessage: (query) => `${t.noMatchesPrefix} "${query}".`,
                    noPagesInAreaMessage: t.noPagesInAreaMessage,
                    pagesHeading: (count) => `${t.pagesHeadingPrefix} · ${count}`,
                    actionsHeading: (count) => `${t.actionsHeadingPrefix} · ${count}`,
                    plannedBadgeLabel: t.plannedLabel,
                    openInNewTabLabel: t.openInNewTabLabel,
                    plannedLabel: t.plannedLabel,
                    keyCapabilitiesHeading: t.keyCapabilitiesHeading,
                    plannedCapabilitiesHeading: t.plannedCapabilitiesHeading,
                    moreCapabilitiesLabel: (count) => `${t.moreCapabilitiesPrefix} ${count}`,
                    viewAllActionsLabel: (count) => `${t.viewAllActionsPrefix} ${count}`,
                    hideActionsLabel: t.hideActionsLabel,
                    backLabel: t.backLabel,
                    closeLabel: t.closeLabel,
                    openAPageTitle: t.openAPageTitle,
                    businessAreasHeading: t.areasLabel,
                  }}
                />
              ) : null}
            </>
          }
        >
          <PageBody>{children}</PageBody>
        </AppFrame>
      </StoreProvider>
    </LocaleProvider>
  );
}
