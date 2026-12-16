// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expect, type Locator, type Page } from "@playwright/test";

const QUIET_MS = 1000;
const trackedNetworks = new WeakMap<Page, NetworkActivity>();

export interface NetworkActivity {
	inFlight: number;
	lastActivity: number;
}

/** Registers (once per page) listeners tracking in-flight requests, so callers can poll for network quiescence. */
export function startTrackingNetwork(page: Page): NetworkActivity {
	let network = trackedNetworks.get(page);

	if (!network) {
		network = { inFlight: 0, lastActivity: Date.now() };
		const settle = (delta: number) => () => {
			network!.inFlight = Math.max(0, network!.inFlight + delta);
			network!.lastActivity = Date.now();
		};

		page.on("request", settle(1));
		page.on("requestfinished", settle(-1));
		page.on("requestfailed", settle(-1));
		trackedNetworks.set(page, network);
	}

	return network;
}

export function isNetworkQuiet(network: NetworkActivity): boolean {
	return network.inFlight === 0 && Date.now() - network.lastActivity >= QUIET_MS;
}

export function uniqueValue(prefix: string): string {
	return `${prefix}-${Date.now()}`;
}

export namespace Selector {
	export const BUTTON = dataRole("button");

	export const CONTENT_BOX = dataRole("contentbox");
	export const CONTENT_BOX_CONTENT = dataRole("contentbox-content");
	export const CONTENT_BOX_FOOTER = dataRole("contentbox-footer");
	export const CONTENT_BOX_HEADER = dataRole("contentbox-header");
	export const CONTENT_BOX_TITLE = dataRole("contentbox-title");

	export const COUNTER = dataRole("counter");

	export const DROPDOWN_TEXT = dataRole("dropdown-text");
	export const AUTOCOMPLETE_INPUT = `[data-role='autocomplete'] input`;
	export const DROPDOWN_ITEM = `[data-role='dropdown-item']`;
	export const CLEAR_BUTTON = `[data-role='autocomplete'] button[aria-label='Clear text']`;

	export const LABEL = dataRole("label");

	export const FILTER_BAR = dataRole("filterbar");
	export const FILTER_CONTENT = dataRole("filter-content");
	export const FILTER_NAME = dataRole("filter-name");
	export const FILTER_OPTIONS = dataRole("filter-options");
	export const FILTER_SELECTOR = dataRole("filter-selector");
	export const FILTER_SELECTOR_ACTION_BAR = dataRole("filter-selector-action-bar");
	export const FILTER_SELECTOR_CONTENT_SECONDARY = dataRole("filter-selector-content-secondary");
	export const FILTER_SELECTOR_CONTENT_PRIMARY = dataRole("filter-selector-content-primary");
	export const FILTER_SELECTOR_LIST_ITEM = dataRole("filter-selector-list-item");

	export const MENU_ITEM = dataRole("menu-item");
	export const MODAL_OVERLAY = dataRole("modal-overlay");

	export const PAGINATION = dataRole("pagination");

	export const PROGRESS_INDICATOR = dataRole("progress-indicator-outer-overlay");

	export const SCREEN = dataRole("screen");

	export const TABLE_BODY_CELL = dataRole("table-body-cell");
	export const TABLE_BODY_ROW = dataRole("table-body-row");
	export const TABLE_HEADER_CELL = dataRole("table-header-cell");
	export const TABLE_HEADER_ROW = dataRole("table-header-row");

	export const TEXT_FIELD_CONTROL = dataRole("text-field-control");

	export function buttonContains(text: string) {
		return `button:contains(${text})`;
	}

	export function selectDropDown(page: Page, text: string) {
		return page.locator(Selector.DROPDOWN_TEXT).getByText(text).locator("..");
	}
}

function dataRole(role: string) {
	return `[data-role="${role}"]`;
}

export enum Showcase {
	PRODUCT_BINDINGS = "#section:Relationships,feature:Form,model:Product",
	BRAND_BINDINGS = "#section:Relationships,feature:Form,model:Brand",
	BUNDLE_BINDINGS = "#section:Relationships,feature:Form,model:Bundle",
	CATEGORY_BINDINGS = "#section:Relationships,feature:Form,model:Category",
	CONTRACT_CDM = "#section:Relationships,model:ContractCDM,module:ContractCDM",
	BUSINESS_PARTNER = "#section:Relationships,model:BusinessPartner-document,module:BusinessPartner",
	BUSINESS_PARTNER_CDM = "#section:Relationships,model:BusinessPartnerCDM,module:BusinessPartnerCDM",
	CONTRACT_CUSTOM_SORTING = "#section:Relationships,model:Contract-document,module:Contract",
	STANDALONE_RELATIONSHIP = "#section:Relationships,feature:Standalone,model:Product",
	CUSTOMIZATION_PARENT_FIELD = "#section:CustomizationExamples,model:Product,module:CustomizationParentField"
}

export function assertCondition(condition: boolean, message?: string): asserts condition {
	if (!condition) {
		throw new Error(message ?? "Generic assertion error - given condition is not met.");
	}
}

export namespace PWUtils {
	export function selectDropDown(page: Page, label: string) {
		return page.locator(Selector.DROPDOWN_TEXT).getByText(label).locator("..");
	}

	export function selectTextFieldByLabel(page: Page, label: string) {
		return page.locator(Selector.TEXT_FIELD_CONTROL).locator("label").getByText(label).locator("..");
	}
}

/** Locates a DualPane by section label, since a positional `.last()` silently targets the wrong pane on multi-DualPane forms. */
export function dualPaneSectionByLabel(page: Page, sectionLabel: string) {
	return page
		.locator(Selector.LABEL, { hasText: sectionLabel })
		.locator(`xpath=following-sibling::*[@data-role="layout-grid"][1]`);
}

// The overview is paginated/sorted, so a fresh document isn't necessarily on the visible page.
export async function searchOverview(page: Page, name: string) {
	const searchBar = page.locator('[role="search"]').filter({ has: page.locator("#Category-overview-search-bar") });
	await searchBar.locator("#Category-overview-search-bar").fill(name);
	await searchBar.getByRole("button", { name: "Search", exact: true }).click();
}

export async function createCategory(page: Page, name: string) {
	await page.getByRole("button", { name: "Add", exact: true }).click();
	await expect(page.getByRole("form")).toBeVisible();
	await page.locator("#a12-name-F1").fill(name);
	await page.getByRole("button", { name: "Commit" }).click();
	await expect(page.getByRole("form")).not.toBeVisible();
	await searchOverview(page, name);
	await expect(page.getByText(name, { exact: true }).first()).toBeVisible();
}

export async function openCategory(page: Page, name: string) {
	await searchOverview(page, name);
	await page.getByText(name, { exact: true }).first().click();
	await expect(page.getByText("Category", { exact: true })).toBeVisible();
}

export function paneOf(section: Locator, label: "Available Items" | "Selected Items") {
	return section.locator(Selector.CONTENT_BOX).filter({ hasText: label });
}

/**
 * Row state assertions for the selected and candidate panes of the new architecture, which render with the
 * `DataTable`. It shows no badges, so the row's `aria-disabled` and the Relationship Engine's row class names are
 * checked instead.
 */
export namespace RowState {
	const ADDED_CLASS = /\brelationship-engine-row--added\b/;
	const REMOVED_CLASS = /\brelationship-engine-row--removed\b/;

	/** A candidate row that cannot be added, e.g. because it is linked already. */
	export async function expectDisabled(row: Locator) {
		await expect(row).toHaveAttribute("aria-disabled", "true");
	}

	/** A selected row whose link is removed but not saved. */
	export async function expectPendingRemoval(row: Locator) {
		await expect(row).toHaveClass(REMOVED_CLASS);
	}

	/** A selected row without pending change: neither added nor removed. */
	export async function expectNoPendingChange(row: Locator) {
		await expect(row).not.toHaveClass(ADDED_CLASS);
		await expect(row).not.toHaveClass(REMOVED_CLASS);
	}
}
