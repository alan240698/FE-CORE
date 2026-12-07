"use client";

import { House, LayoutGrid, Ticket } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { SessionBootstrap, StoreProvider, TimeZoneSync } from "@archetype/core";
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
import { ticketReducer } from "../modules/it-ticket/store/ticketSlice";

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
 * This file MUST be a separate "use client" module instead of calling StoreProvider
 * directly in layout.tsx - confirmed with a real build: layout.tsx is a Server
 * Component by default, and passing ticketReducer (a FUNCTION) as a prop straight
 * down to StoreProvider (a Client Component) gets blocked by Next.js with "Functions
 * cannot be passed directly to Client Components". This file runs entirely on the
 * client, so it imports and uses ticketReducer within the same module - no boundary
 * is crossed. The same reasoning now also covers the rest of this file's state
 * (useWorkspaceTabs, the command palette/new-tab dialog's open state).
 *
 * Every visible string is a flat key in messages/{en,vi}.ts; the per-item/per-count
 * labels the layout components need are built here as small closures over those flat
 * strings - see apps/shell/app/providers.tsx's own doc comment for why (this file is
 * the mirror image of that one: same layout system, the opposite Multi-Zones side,
 * see each `WorkspacePage.external` value below).
 */
export interface ItTicketMessages {
  brandName: string;
  productName: string;
  navHome: string;
  heading: string;
  userGuest: string;
  settingsLabel: string;
  notificationsLabel: string;
  languageLabel: string;
  newTabLabel: string;
  openNavigationLabel: string;
  productsMenuLabel: string;
  quickSearchLabel: string;
  quickSearchPlaceholder: string;
  searchFieldLabel: string;
  resultsLabel: string;
  paletteEmptyMessage: string;
  escapeHint: string;
  tabsAriaLabel: string;
  scrollTabsLeftLabel: string;
  scrollTabsRightLabel: string;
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
  noAreasMessage: string;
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
  /** Basename-relative to THIS zone (it-ticket's own basePath, auto-prepended by
   * `router.push()`) when `external` is false. */
  href: string;
  /** `true` for a page served by a different Multi-Zones origin (shell) - needs a
   * hard navigation (`window.location`), never `router.push()` - confirmed by a real
   * bug this flag fixes: `router.push("/it-ticket")` from inside it-ticket (basePath
   * "/it-ticket") would itself resolve to "/it-ticket/it-ticket". */
  external: boolean;
}

/** Always "it-ticket" today - this app has exactly one real route. Recompute from
 * `usePathname()` instead the day it gets a 2nd real page. */
const CURRENT_PAGE_ID: PageId = "it-ticket";

export function Providers({
  locale,
  timeZone,
  messages: t,
  children,
}: {
  locale: Locale;
  /** Already resolved server-side (`getRequestTimeZone()`). */
  timeZone: string;
  messages: ItTicketMessages;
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
      external: true,
    },
    {
      id: "it-ticket",
      label: t.heading,
      description: t.itTicketPageDescription,
      icon: Ticket,
      href: "/",
      external: false,
    },
  ];
  const findPage = (id: string) => pages.find((page) => page.id === id);

  const navigateTo = (page: WorkspacePage) => {
    if (page.external) window.location.href = page.href;
    else router.push(page.href);
  };

  const workspace = useWorkspaceTabs(CURRENT_PAGE_ID);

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
    <LocaleProvider initialLocale={locale} initialTimeZone={timeZone}>
      <StoreProvider extraReducers={{ ticket: ticketReducer }}>
        <SessionBootstrap />
        <TimeZoneSync />
        <AppFrame
          sidebarDialogLabel={t.sidebarAriaLabel}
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
                    noAreasMessage: t.noAreasMessage,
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
