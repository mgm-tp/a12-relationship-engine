/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

import { test, expect, type Locator, type Page } from "@playwright/test";

import { seed } from "../../support/command.js";
import {
	Selector,
	Showcase,
	createCategory,
	dualPaneSectionByLabel,
	openCategory,
	paneOf,
	searchOverview
} from "../../support/utils.js";

// A12RE-297: a self-referencing CategoryCategory document must resolve each pane's sourceDocRef to itself.

interface QueryConstraint {
	readonly operator: string;
	readonly operand?: QueryConstraint;
	readonly value?: string;
}

interface RpcItem {
	readonly id?: string;
	readonly params?: {
		readonly query?: {
			readonly constraint?: QueryConstraint;
			readonly links?: readonly { readonly targetRole?: string }[];
		};
	};
}

function parseRpcItems(postData: unknown): readonly RpcItem[] {
	const items = Array.isArray(postData) ? postData : [postData];

	return items.filter((item): item is RpcItem => typeof item === "object" && item !== null);
}

test.describe.configure({ mode: "serial" });

test.describe("Self-referencing dual binding — both roles on one document (A12RE-297)", () => {
	test.beforeAll(async () => {
		await seed();
	});

	test.beforeAll(async ({ browser }) => {
		const page = await browser.newPage();
		await page.goto(Showcase.CATEGORY_BINDINGS);
		await expect(page.getByText("List of categories")).toBeVisible();
		await createCategory(page, "Root A297");
		await addSubCategory(page, "Root A297", "Middle B297");
		await addSubCategory(page, "Middle B297", "Leaf C297");
		await page.close();
	});

	test("renders both DualPanes", async ({ page }) => {
		await openMiddleCategory(page);

		await expect(dualPaneSectionByLabel(page, "Sub Categories")).toBeVisible();
		await expect(dualPaneSectionByLabel(page, "Parent Categories")).toBeVisible();
	});

	test("panes' selected items are disjoint", async ({ page }) => {
		await openMiddleCategory(page);

		const subSelected = paneOf(dualPaneSectionByLabel(page, "Sub Categories"), "Selected Items");
		const parentSelected = paneOf(dualPaneSectionByLabel(page, "Parent Categories"), "Selected Items");

		await expectExactRows(subSelected, ["Leaf C297"]);
		await expectExactRows(parentSelected, ["Root A297"]);

		const subSelectedTexts = await subSelected.locator(Selector.TABLE_BODY_ROW).allTextContents();
		const parentSelectedTexts = await parentSelected.locator(Selector.TABLE_BODY_ROW).allTextContents();
		expect(subSelectedTexts.length).toBeGreaterThan(0);
		expect(parentSelectedTexts.length).toBeGreaterThan(0);
		expect(subSelectedTexts.some((text) => parentSelectedTexts.includes(text))).toBe(false);
	});

	test("neither pane offers the open document", async ({ page }) => {
		await openMiddleCategory(page);

		const subAvailable = paneOf(dualPaneSectionByLabel(page, "Sub Categories"), "Available Items");
		const parentAvailable = paneOf(dualPaneSectionByLabel(page, "Parent Categories"), "Available Items");

		await expect(subAvailable.locator(Selector.TABLE_BODY_ROW).filter({ hasText: "Middle B297" })).toHaveCount(0);
		await expect(parentAvailable.locator(Selector.TABLE_BODY_ROW).filter({ hasText: "Middle B297" })).toHaveCount(0);

		// Already-linked rows remain present, not greyed out or hidden.
		await expect(subAvailable.locator(Selector.TABLE_BODY_ROW).filter({ hasText: "Leaf C297" })).toHaveCount(1);
		await expect(parentAvailable.locator(Selector.TABLE_BODY_ROW).filter({ hasText: "Root A297" })).toHaveCount(1);
	});

	test("shows the inherited parent link before Commit (A12RE-297)", async ({ page }) => {
		await openAddSubCategoryForm(page, "Middle B297");

		const parentSelected = paneOf(dualPaneSectionByLabel(page, "Parent Categories"), "Selected Items");
		const badgeCount = await badgeValue(parentSelected);
		const rowCount = await parentSelected.locator(Selector.TABLE_BODY_ROW).count();

		expect(rowCount).toBe(badgeCount);
		expect(rowCount).toBe(1);
		await expect(parentSelected.locator(Selector.TABLE_BODY_ROW).filter({ hasText: "Middle B297" })).toHaveCount(1);

		// Non-committing teardown: page.goto() auto-accepts the dirty-form beforeunload dialog.
		await page.goto(Showcase.CATEGORY_BINDINGS);
	});

	test("Add sub category load batches the parent-link fetch with the pane queries (A12RE-297)", async ({ page }) => {
		await page.goto(Showcase.CATEGORY_BINDINGS);
		await expect(page.getByText("List of categories")).toBeVisible();
		await searchOverview(page, "Middle B297");
		const overview = page.getByLabel("List of categories");
		const parentRow = overview.locator(Selector.TABLE_BODY_ROW).filter({ hasText: "Middle B297" }).first();

		const rpcRequests: unknown[] = [];
		await page.route("**/api/v2/rpc", async (route) => {
			rpcRequests.push(route.request().postDataJSON());
			await route.continue();
		});

		await parentRow.getByRole("button", { name: "Add sub category" }).click();
		await expect(page.getByRole("form")).toBeVisible();

		// Scope to the data-loading batch via the "subtree-" request id, since LIST_MODELS_INTERNAL is a separate pre-existing mechanism.
		const dataLoadingBatches = rpcRequests
			.map((payload) => parseRpcItems(payload))
			.filter((items) => items.some((item) => item.id?.startsWith("subtree-")));

		expect(
			dataLoadingBatches.length,
			`observed ${dataLoadingBatches.length} RPC requests carrying the parent-link/groupPath entry, expected exactly 1 — proving it rides in the same batch as the pane queries, not a separate round trip`
		).toBe(1);

		const [batch] = dataLoadingBatches;
		const paneQueryItems = batch.filter((item) => item.id?.startsWith("OverviewEngineDataProvider-"));
		expect(
			paneQueryItems.length,
			`observed ${batch.length} items in the parent-link's batch, expected Selected/Available-Items pane-query entries alongside it`
		).toBeGreaterThan(0);

		// Non-committing teardown: page.goto() auto-accepts the dirty-form beforeunload dialog.
		await page.goto(Showcase.CATEGORY_BINDINGS);
	});

	test("candidate queries anchor on the open document's own docRef", async ({ page }) => {
		let openDocumentDocRef: string | undefined;
		const candidateAnchorByTargetRole = new Map<string, string>();

		await page.route("**/api/v2/rpc", async (route) => {
			for (const item of parseRpcItems(route.request().postDataJSON())) {
				const constraint = item.params?.query?.constraint;
				const targetRole = item.params?.query?.links?.[0]?.targetRole;

				if (item.id === "document" && constraint?.operator === "exact_match") {
					openDocumentDocRef ??= constraint.value;
				}

				if (constraint?.operator === "not" && constraint.operand?.operator === "exact_match" && targetRole) {
					candidateAnchorByTargetRole.set(targetRole, constraint.operand.value ?? "");
				}
			}

			await route.continue();
		});

		await openMiddleCategory(page);

		await expect.poll(() => candidateAnchorByTargetRole.size).toBe(2);
		expect(openDocumentDocRef).toBeDefined();
		expect(candidateAnchorByTargetRole.get("ParentCategory")).toBe(openDocumentDocRef);
		expect(candidateAnchorByTargetRole.get("ChildCategory")).toBe(openDocumentDocRef);
	});
});

async function openMiddleCategory(page: Page) {
	await page.goto(Showcase.CATEGORY_BINDINGS);
	await expect(page.getByText("List of categories")).toBeVisible();
	await openCategory(page, "Middle B297");
}

async function addSubCategory(page: Page, parentName: string, childName: string) {
	await searchOverview(page, parentName);
	const overview = page.getByLabel("List of categories");
	const parentRow = overview.locator(Selector.TABLE_BODY_ROW).filter({ hasText: parentName }).first();
	await parentRow.getByRole("button", { name: "Add sub category" }).click();
	await expect(page.getByRole("form")).toBeVisible();
	await page.locator("#a12-name-F1").fill(childName);
	await page.getByRole("button", { name: "Commit" }).click();
	await expect(page.getByRole("form")).not.toBeVisible();
	await searchOverview(page, childName);
	await expect(overview.getByText(childName, { exact: true }).first()).toBeVisible();
}

async function expectExactRows(pane: Locator, expectedNames: readonly string[]) {
	await expect(pane.locator(Selector.TABLE_BODY_ROW)).toHaveCount(expectedNames.length);

	for (const name of expectedNames) {
		await expect(pane.locator(Selector.TABLE_BODY_ROW).filter({ hasText: name })).toHaveCount(1);
	}
}

async function openAddSubCategoryForm(page: Page, parentName: string) {
	await page.goto(Showcase.CATEGORY_BINDINGS);
	await expect(page.getByText("List of categories")).toBeVisible();
	await searchOverview(page, parentName);
	const overview = page.getByLabel("List of categories");
	const parentRow = overview.locator(Selector.TABLE_BODY_ROW).filter({ hasText: parentName }).first();
	await parentRow.getByRole("button", { name: "Add sub category" }).click();
	await expect(page.getByRole("form")).toBeVisible();
}

async function badgeValue(pane: Locator): Promise<number> {
	// Both the counter and its "done" checkmark span are [aria-hidden="true"], so narrow to the digits-only one.
	const digits = await pane
		.locator(Selector.COUNTER)
		.locator('span[aria-hidden="true"]')
		.filter({ hasText: /^\d+$/ })
		.textContent();

	return Number(digits);
}
