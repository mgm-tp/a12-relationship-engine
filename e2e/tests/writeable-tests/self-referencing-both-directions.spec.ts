// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// This spec checks the both-directions flow end to end, but it does not guard the source/target
// participant distinction: it also passes without it. CategoryCategory sets duplicatesAllowed: true,
// so the relationship runs in exclude mode, and its links have an explicit maxDepth. Neither path that
// breaks for a self-referencing relationship in include mode, or without maxDepth, is reached here.
//
// The regression guard is the colocated unit tests: selectionState.selfReferencing.test.ts,
// draftingDocs.selfReferencing.test.ts, docRef.selfReferencing*.test.ts and
// OERequestSelectorMapFactory.test.ts.

import { test, expect, type Page } from "@playwright/test";

import { seed } from "../../support/command.js";
import {
	Selector,
	Showcase,
	createCategory,
	dualPaneSectionByLabel,
	openCategory,
	paneOf,
	RowState
} from "../../support/utils.js";

test.describe.configure({ mode: "serial" });

test.describe("Self-referencing relationship followed in both directions", () => {
	test.beforeAll(seed);
	test.beforeEach(async ({ page }) => {
		await page.goto(Showcase.CATEGORY_BINDINGS);
		await expect(page.getByText("List of categories")).toBeVisible();
	});

	test("Linking via Sub Categories and Parent Categories on the same document keeps each link in its own pane", async ({
		page
	}) => {
		await createCategory(page, "BothDirectionsRoot");
		await createCategory(page, "BothDirectionsChild");
		await createCategory(page, "BothDirectionsParent");

		await openCategory(page, "BothDirectionsRoot");

		await linkInDualPaneSection(page, "Sub Categories", "BothDirectionsChild");
		await assertLinkNotPresent(page, "Parent Categories", "BothDirectionsChild");
		await assertPendingChangeCounterVisible(page, "Sub Categories");
		await assertPendingChangeCounterAbsent(page, "Parent Categories");

		await linkInDualPaneSection(page, "Parent Categories", "BothDirectionsParent");
		await assertLinkNotPresent(page, "Sub Categories", "BothDirectionsParent");

		await page.getByRole("button", { name: "Commit" }).click();
		await expect(page.getByRole("form")).not.toBeVisible();

		await openCategory(page, "BothDirectionsRoot");

		await assertLinkPresent(page, "Sub Categories", "BothDirectionsChild");
		await assertLinkNotPresent(page, "Parent Categories", "BothDirectionsChild");

		await assertLinkPresent(page, "Parent Categories", "BothDirectionsParent");
		await assertLinkNotPresent(page, "Sub Categories", "BothDirectionsParent");
		await page.getByRole("button", { name: "Commit" }).click();
		await expect(page.getByRole("form")).not.toBeVisible();

		await openCategory(page, "BothDirectionsChild");
		await assertLinkPresent(page, "Parent Categories", "BothDirectionsRoot");
		await assertLinkNotPresent(page, "Sub Categories", "BothDirectionsRoot");
		await page.getByRole("button", { name: "Commit" }).click();
		await expect(page.getByRole("form")).not.toBeVisible();

		await openCategory(page, "BothDirectionsParent");
		await assertLinkPresent(page, "Sub Categories", "BothDirectionsRoot");
		await assertLinkNotPresent(page, "Parent Categories", "BothDirectionsRoot");
	});

	test("Unlinking via Sub Categories leaves the Parent Categories link of the same document untouched", async ({
		page
	}) => {
		await createCategory(page, "UnlinkRoot");
		await createCategory(page, "UnlinkChild");
		await createCategory(page, "UnlinkParent");

		await openCategory(page, "UnlinkRoot");
		await linkInDualPaneSection(page, "Sub Categories", "UnlinkChild");
		await linkInDualPaneSection(page, "Parent Categories", "UnlinkParent");
		await page.getByRole("button", { name: "Commit" }).click();
		await expect(page.getByRole("form")).not.toBeVisible();

		await openCategory(page, "UnlinkRoot");
		await selectedLink(page, "Sub Categories", "UnlinkChild").locator(Selector.BUTTON).click();
		await RowState.expectPendingRemoval(selectedLink(page, "Sub Categories", "UnlinkChild"));
		await RowState.expectNoPendingChange(selectedLink(page, "Parent Categories", "UnlinkParent"));
		await assertPendingChangeCounterVisible(page, "Sub Categories");
		await assertPendingChangeCounterAbsent(page, "Parent Categories");

		await page.getByRole("button", { name: "Commit" }).click();
		await expect(page.getByRole("form")).not.toBeVisible();

		await openCategory(page, "UnlinkRoot");
		await assertLinkNotPresent(page, "Sub Categories", "UnlinkChild");
		await assertLinkPresent(page, "Parent Categories", "UnlinkParent");
	});
});

async function linkInDualPaneSection(page: Page, sectionLabel: string, name: string) {
	const section = dualPaneSectionByLabel(page, sectionLabel);
	const candidates = paneOf(section, "Available Items");

	await candidates.getByPlaceholder("Search").fill(name);
	await candidates.getByRole("button", { name: "Search", exact: true }).click();

	const candidate = candidates.locator(Selector.TABLE_BODY_ROW).filter({ hasText: name }).first();
	await candidate.locator(Selector.BUTTON).click();

	await assertLinkPresent(page, sectionLabel, name);
}

function selectedLink(page: Page, sectionLabel: string, name: string) {
	const section = dualPaneSectionByLabel(page, sectionLabel);
	const selected = paneOf(section, "Selected Items");

	return selected.locator(Selector.TABLE_BODY_ROW).filter({ hasText: name }).first();
}

async function assertLinkPresent(page: Page, sectionLabel: string, name: string) {
	await expect(selectedLink(page, sectionLabel, name)).toBeVisible();
}

async function assertLinkNotPresent(page: Page, sectionLabel: string, name: string) {
	await expect(selectedLink(page, sectionLabel, name)).not.toBeVisible();
}

async function assertPendingChangeCounterVisible(page: Page, sectionLabel: string) {
	const section = dualPaneSectionByLabel(page, sectionLabel);
	const selected = paneOf(section, "Selected Items");
	await expect(selected.locator(Selector.COUNTER)).toBeVisible();
}

async function assertPendingChangeCounterAbsent(page: Page, sectionLabel: string) {
	const section = dualPaneSectionByLabel(page, sectionLabel);
	const selected = paneOf(section, "Selected Items");
	await expect(selected.locator(Selector.COUNTER)).toHaveCount(0);
}
