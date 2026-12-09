"use client";

import { LayoutGrid, LogOut } from "lucide-react";
import { Suspense, lazy, useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { pickMessages, useLocale } from "@archetype/i18n";
import { clearCache } from "../../../hooks/useCache";
import { clearWorkspaceTabs, useWorkspaceTabs } from "../../../hooks/useWorkspaceTabs";
import { Button } from "../../atoms/button";
import { uiMutedIcon } from "../../utils/ui-surface";
import type { CommandPaletteItem } from "../../overlays/command-palette";
import type { NewTabArea } from "../../overlays/new-tab-dialog/new-tab-dialog";
import { NotificationsMenu } from "../../overlays/notifications-menu";
import { Breadcrumb } from "../breadcrumb";
import { AppFrame } from "../frame/app-frame";
import { AppHeader } from "../frame/app-header";
import { AppSidebar } from "../frame/app-sidebar";
import { PageBody } from "../frame/page-body";
import { LanguageSwitcher } from "../language-switcher";
import { ProductSwitcher } from "../sidebar/product-switcher";
import { ShellSidebar } from "../sidebar/shell-sidebar";
import { SidebarAccount } from "../sidebar/sidebar-account";
import { SidebarPinned } from "../sidebar/sidebar-pinned";
import { SidebarRecents } from "../sidebar/sidebar-recents";
import { SidebarSearch } from "../sidebar/sidebar-search";
import { TabStrip } from "../tab-strip";
import type { TabStripAction } from "../tab-strip";
import { WORKSPACE_MESSAGES } from "./messages";
import { WORKSPACE_PAGES } from "./pages";
import type { WorkspaceZone } from "./pages";

// Modals mounted only once opened - split out of the initial bundle.
const CommandPalette = lazy(() =>
  import("../../overlays/command-palette").then((mod) => ({ default: mod.CommandPalette })),
);
const NewTabDialog = lazy(() =>
  import("../../overlays/new-tab-dialog/new-tab-dialog").then((mod) => ({
    default: mod.NewTabDialog,
  })),
);

/** The router calls the chrome needs - Next.js's `useRouter()` satisfies it as is. */
export interface WorkspaceRouter {
  push: (href: string) => void;
  back: () => void;
  forward: () => void;
}

export interface WorkspaceChromeProps {
  /** The zone rendering the chrome; a page of another zone is a full page load. */
  zone: WorkspaceZone;
  /** This zone's Next.js basePath ("" for the shell). */
  basePath?: string;
  /** The page being shown (a `WORKSPACE_PAGES` id). */
  currentPageId: string;
  router: WorkspaceRouter;
  /** The signed-in user's name; the guest wording when absent. */
  accountName?: string;
  /** The signed-in user's id: scopes the stored tabs/pins/recents to that user. Unknown =
   * nothing is read or stored (no one sees another person's history). */
  accountId?: string;
  /**
   * Which pages to offer (the shape of core's `MenuGrants`): a Set = only those paths;
   * `null` = not known yet / refused - only always-visible pages; `undefined` = no
   * permission data (menu unavailable, Storybook) - every page. The home page and the
   * current page always show. Hiding a link is UX only; the backend authorizes calls.
   */
  grantedPaths?: ReadonlySet<string> | null;
  /** Shows a sign-out button; the chrome also clears `useCache` and this user's stored
   * workspace. */
  onSignOut?: () => void;
  children: ReactNode;
}

interface ResolvedPage {
  id: string;
  label: string;
  description: string;
  icon: LucideIcon;
  /** Router path inside this zone, or the absolute path for another zone. */
  href: string;
  /** Served by another zone: needs a hard navigation, never `router.push()`. */
  external: boolean;
}

function toZonePath(path: string, basePath: string): string {
  if (!basePath) return path;
  if (path === basePath) return "/";
  return path.startsWith(`${basePath}/`) ? path.slice(basePath.length) : path;
}

/**
 * The signed-in workspace frame every zone renders - sidebar, tabs, breadcrumb, quick
 * search and new-tab dialog - over the shared page list (`WORKSPACE_PAGES`). Text follows
 * the current locale (`useLocale()`), so the language switcher updates it instantly.
 */
export function WorkspaceChrome({
  zone,
  basePath = "",
  currentPageId,
  router,
  accountName,
  accountId,
  grantedPaths,
  onSignOut,
  children,
}: WorkspaceChromeProps) {
  const { locale } = useLocale();
  const t = pickMessages(locale, WORKSPACE_MESSAGES);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [newTabOpen, setNewTabOpen] = useState(false);

  const isVisible = (page: (typeof WORKSPACE_PAGES)[number]) =>
    grantedPaths === undefined ||
    page.alwaysVisible === true ||
    page.id === currentPageId ||
    grantedPaths?.has(page.path) === true;

  const pages: ResolvedPage[] = WORKSPACE_PAGES.filter(isVisible).map((page) => {
    const external = page.zone !== zone;
    return {
      id: page.id,
      label: t[page.labelKey],
      description: t[page.descriptionKey],
      icon: page.icon,
      external,
      href: external ? page.path : toZonePath(page.path, basePath),
    };
  });
  const findPage = (id: string) => pages.find((page) => page.id === id);

  const navigateTo = (page: ResolvedPage) => {
    if (page.external) window.location.assign(page.href);
    else router.push(page.href);
  };
  const navigateToId = (id: string) => {
    const page = findPage(id);
    if (page) navigateTo(page);
  };

  const workspace = useWorkspaceTabs(currentPageId, accountId);

  // Closing the active tab only moves `activeTabId`; this effect performs the navigation.
  useEffect(() => {
    if (workspace.activeTabId !== currentPageId) navigateToId(workspace.activeTabId);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- react to tab changes only
  }, [workspace.activeTabId]);

  const tabContextActions = (tabId: string): TabStripAction[] => {
    const pinned = workspace.pinnedIds.includes(tabId);
    return [
      {
        label: pinned ? t.unpinFromSidebarLabel : t.pinToSidebarLabel,
        onSelect: () => (pinned ? workspace.unpinPage(tabId) : workspace.pinPage(tabId)),
      },
    ];
  };

  const pagesById = (ids: readonly string[]) =>
    ids.flatMap((id) => {
      const page = findPage(id);
      return page ? [page] : [];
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
      pages: pages.map(({ id, label, description, icon }) => ({ id, label, description, icon })),
    },
  ];

  const currentPage = findPage(currentPageId);

  return (
    <AppFrame
      sidebarDialogLabel={t.sidebarAriaLabel}
      sidebar={
        <AppSidebar
          ariaLabel={t.sidebarAriaLabel}
          header={
            <ProductSwitcher
              brand={t.brandName}
              products={pages.map((page) => ({ id: page.id, name: page.label }))}
              currentId={currentPageId}
              onChange={navigateToId}
              menuLabel={t.productsMenuLabel}
            />
          }
          search={
            <SidebarSearch
              onOpen={() => setPaletteOpen(true)}
              labels={{ triggerLabel: t.quickSearchLabel, placeholder: t.quickSearchPlaceholder }}
            />
          }
          account={
            <SidebarAccount
              name={accountName ?? t.userGuest}
              actions={
                onSignOut ? (
                  <Button
                    variant="ghost"
                    iconOnly
                    icon={<LogOut />}
                    aria-label={t.signOutLabel}
                    title={t.signOutLabel}
                    className={uiMutedIcon}
                    onClick={() => {
                      clearCache();
                      if (accountId !== undefined) clearWorkspaceTabs(accountId);
                      onSignOut();
                    }}
                  />
                ) : undefined
              }
            />
          }
        >
          <ShellSidebar
            ariaLabel={t.pagesAriaLabel}
            sections={[
              {
                label: "",
                items: pages.map((page) => ({
                  label: page.label,
                  icon: <page.icon />,
                  active: page.id === currentPageId,
                  onSelect: () => navigateTo(page),
                })),
              },
            ]}
          />
          <SidebarPinned
            items={pagesById(workspace.pinnedIds).map((page) => ({
              id: page.id,
              label: page.label,
              icon: page.icon,
              active: page.id === currentPageId,
              onSelect: () => navigateTo(page),
            }))}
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
          <SidebarRecents
            items={pagesById(workspace.recentIds).map((page) => ({
              id: page.id,
              label: page.label,
              active: page.id === currentPageId,
              onSelect: () => navigateTo(page),
            }))}
            label={t.recentsLabel}
          />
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
                  unreadAriaLabel: (count) => `${t.notificationsLabel}, ${count} ${t.unreadSuffix}`,
                  markAllReadLabel: t.markAllReadLabel,
                  unreadDotLabel: t.unreadDotLabel,
                }}
              />
            </>
          }
        >
          <TabStrip
            tabs={pagesById(workspace.tabIds).map(({ id, label, icon }) => ({ id, label, icon }))}
            activeId={currentPageId}
            onActivate={navigateToId}
            onClose={workspace.closeTab}
            contextActions={tabContextActions}
            ariaLabel={t.tabsAriaLabel}
            scrollLeftLabel={t.scrollTabsLeftLabel}
            scrollRightLabel={t.scrollTabsRightLabel}
            closeTabLabel={t.closeTabLabel}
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
        <Suspense fallback={null}>
          {paletteOpen ? (
            <CommandPalette
              open={paletteOpen}
              onClose={() => setPaletteOpen(false)}
              items={commandPaletteItems}
              onSelect={(item) => navigateToId(item.id)}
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
              initialPageId={currentPageId}
              onOpen={(pageId) => {
                setNewTabOpen(false);
                navigateToId(pageId);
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
        </Suspense>
      }
    >
      <PageBody>{children}</PageBody>
    </AppFrame>
  );
}
