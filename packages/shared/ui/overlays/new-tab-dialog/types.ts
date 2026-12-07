import type { LucideIcon } from "lucide-react";

// -----------------------------------------------------------------------------
// Public types
// -----------------------------------------------------------------------------

export interface NewTabCapability {
  id: string;
  label: string;
  description: string;
}

export interface NewTabPage {
  id: string;
  label: string;
  description: string;
  icon?: LucideIcon;
  group?: {
    id: string;
    label: string;
  };
  keywords?: string[];
  actions?: string[];
  capabilities?: NewTabCapability[];
  available?: boolean;
  note?: string;
}

export interface NewTabArea {
  id: string;
  label: string;
  description?: string;
  icon: LucideIcon;
  pages: NewTabPage[];
}

export interface NewTabDialogLabels {
  dialogAriaLabel: string;
  searchAriaLabel: string;
  searchPlaceholder: string;
  escapeHint: string;
  areasAriaLabel: string;
  pagesAriaLabel: string;
  noMatchesMessage: (query: string) => string;
  noPagesInAreaMessage: string;
  noAreasMessage: string;
  pagesHeading: (count: number) => string;
  actionsHeading: (count: number) => string;
  plannedBadgeLabel: string;
  openInNewTabLabel: string;
  plannedLabel: string;
  keyCapabilitiesHeading: string;
  plannedCapabilitiesHeading: string;
  moreCapabilitiesLabel: (count: number) => string;
  viewAllActionsLabel: (count: number) => string;
  hideActionsLabel: string;
  backLabel: string;
  closeLabel: string;
  openAPageTitle: string;
  businessAreasHeading: string;
}

export interface NewTabDialogProps {
  areas: NewTabArea[];
  labels: NewTabDialogLabels;
  initialPageId?: string;
  onOpen: (pageId: string) => void;
  onClose: () => void;
  showPlanned?: boolean;
}

// -----------------------------------------------------------------------------
// Internal types shared across search.ts/shared.tsx/desktop.tsx/mobile.tsx
// -----------------------------------------------------------------------------

export interface PageResult {
  page: NewTabPage;
  area: NewTabArea;
  tier: 0 | 1 | 2 | 3;
}

export interface ActionResult {
  page: NewTabPage;
  area: NewTabArea;
  actionName: string;
  tier: 0 | 1 | 2;
}

export interface Section {
  group?: NewTabPage["group"];
  pages: NewTabPage[];
}
