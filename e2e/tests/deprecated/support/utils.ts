// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Page } from "@playwright/test";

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
	CATEGORY_BINDINGS = "#section:Relationships,feature:Form,model:Category",
	CONTRACT_CDM = "#section:Relationships,model:ContractCDM,module:ContractCDM",
	BUSINESS_PARTNER = "#section:Relationships,model:BusinessPartner-document,module:BusinessPartner",
	BUSINESS_PARTNER_CDM = "#section:Relationships,model:BusinessPartnerCDM,module:BusinessPartnerCDM",
	CONTRACT_CUSTOM_SORTING = "#section:Relationships,model:Contract-document,module:Contract",
	STANDALONE_RELATIONSHIP = "#section:Relationships,feature:Standalone,model:Product"
}

export namespace PWUtils {
	export function selectDropDown(page: Page, label: string) {
		return page.locator(Selector.DROPDOWN_TEXT).getByText(label).locator("..");
	}

	export function selectTextlineByLabel(page: Page, label: string) {
		return page.locator(Selector.TEXT_FIELD_CONTROL).locator("label").getByText(label).locator("..");
	}
}

/** Locates a DualPane by section label, since a positional `.last()` silently targets the wrong pane on multi-DualPane forms. */
export function dualPaneSectionByLabel(page: Page, sectionLabel: string) {
	return page
		.locator(Selector.LABEL, { hasText: sectionLabel })
		.locator(`xpath=following-sibling::*[@data-role="layout-grid"][1]`);
}
