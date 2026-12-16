// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, type Page } from "@playwright/test";

import { seed } from "../../support/command.js";
import { Selector, Showcase, dualPaneSectionByLabel } from "../../support/utils.js";

test.describe.configure({ mode: "serial" });

test.describe("Category bindings - no link document", () => {
	test.beforeAll(seed);
	test.beforeEach(async ({ page }) => {
		await page.goto(Showcase.CATEGORY_BINDINGS);
		await expect(page.getByText("List of categories")).toBeVisible();
	});

	test("New category form pre-fills name from Form Model initialValue (A12RE-312)", async ({ page }) => {
		await page.getByRole("button", { name: "Add", exact: true }).click();
		await expect(page.getByRole("form")).toBeVisible();

		await expect(page.locator("#a12-name-F1")).toHaveValue("Initial Category Name");
	});

	test("Add link by Dual Pane should work", async ({ page }) => {
		await page.getByText("Guw Section").click();
		await expect(page.getByText("Category", { exact: true })).toBeVisible();

		await linkToSubCategory(page, "Vucujuhu Group");
		await page.getByRole("button", { name: "Commit" }).click();
		await expect(page.getByRole("form")).not.toBeVisible();
	});

	test("Add new category with link, then commit (A12RE-161)", async ({ page }) => {
		await addNewCategoryWithoutLink(page, "Cat3SubCategory");

		await page.getByRole("button", { name: "Add", exact: true }).click();
		await expect(page.getByRole("form")).toBeVisible();
		await page.locator("#a12-name-F1").fill("Cat 3");

		await linkToSubCategory(page, "Cat3SubCategory");

		await page.getByRole("button", { name: "Commit" }).click();
		await expect(page.getByRole("form")).not.toBeVisible();
		await expect(page.getByText("Cat 3", { exact: true }).first()).toBeVisible();
	});

	test("Add new category and save, then add link and commit", async ({ page }) => {
		const overview = page.getByLabel("List of categories");

		await addNewCategoryWithoutLink(page, "Cat4SubCategory");
		await expect(overview.getByText("Cat4SubCategory", { exact: true }).first()).toBeVisible();

		await page.getByRole("button", { name: "Add", exact: true }).click();
		await expect(page.getByRole("form")).toBeVisible();
		await page.locator("#a12-name-F1").fill("Cat 4");
		await page.locator("#a12-name-F1").blur();
		await page.getByRole("button", { name: "Save" }).click();
		await expect(overview.getByText("Cat 4", { exact: true }).first()).toBeVisible();
		await linkToSubCategory(page, "Cat4SubCategory");
		await page.getByRole("button", { name: "Commit" }).click();
		await expect(page.getByRole("form")).not.toBeVisible();
	});
});

async function addNewCategoryWithoutLink(page: Page, categoryName: string) {
	await page.getByRole("button", { name: "Add", exact: true }).click();
	await expect(page.getByRole("form")).toBeVisible();
	await page.locator("#a12-name-F1").fill(categoryName);
	await page.getByRole("button", { name: "Commit" }).click();
	await expect(page.getByRole("form")).not.toBeVisible();
	await expect(page.getByText(categoryName, { exact: true }).first()).toBeVisible();
}

async function linkToSubCategory(page: Page, subCategoryName: string) {
	const subCategoriesSection = dualPaneSectionByLabel(page, "Sub Categories");
	const candidates = subCategoriesSection.locator(Selector.CONTENT_BOX).filter({ hasText: "Available Items" });

	// Search for the candidate to guarantee it surfaces regardless of page ordering
	await candidates.getByPlaceholder("Search").fill(subCategoryName);
	await candidates.getByRole("button", { name: "Search", exact: true }).click();

	const candidate = candidates.locator(Selector.TABLE_BODY_ROW).filter({ hasText: subCategoryName }).first();
	await candidate.locator(Selector.BUTTON).click();

	const links = subCategoriesSection.locator(Selector.CONTENT_BOX).filter({ hasText: "Selected Items" });
	const link = links.locator(Selector.TABLE_BODY_ROW).filter({ hasText: subCategoryName }).first();
	await expect(link).toBeVisible();
}
