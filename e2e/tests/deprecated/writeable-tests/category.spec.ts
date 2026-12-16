// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, type Page } from "@playwright/test";

import { seed } from "../../../support/command";
import { Selector, Showcase, dualPaneSectionByLabel } from "../support/utils";

test.describe("Category bindings - no link document", () => {
	test.beforeAll(seed);
	test.beforeEach(async ({ page }) => {
		await page.goto(Showcase.CATEGORY_BINDINGS);
		await expect(page.getByText("List of categories")).toBeVisible();
	});

	test("Add link by Dual Pane should work", async ({ page }) => {
		await page.getByText("Guw Section").click();
		await expect(page.getByText("Category", { exact: true })).toBeVisible();

		await linkToSubCategory(page, "Vucujuhu Group");
		await page.getByRole("button", { name: "Commit" }).click();
		await expect(page.getByRole("form")).not.toBeVisible();
	});

	test.describe("Add new category with link, then commit (A12RE-161)", () => {
		test("should work", async ({ page }) => {
			await addNewCategoryWithoutLink(page, "Cat3SubCategory");

			await page.getByRole("button", { name: "Add", exact: true }).click();
			await expect(page.getByRole("form")).toBeVisible();
			await page.locator("#a12-name-F1").fill("Cat 3");

			await linkToSubCategory(page, "Cat3SubCategory");

			await page.getByRole("button", { name: "Commit" }).click();
			await expect(page.getByRole("form")).not.toBeVisible();
			await expect(page.getByText("Cat 3", { exact: true }).first()).toBeVisible();
		});
	});

	test.describe("Add new category and save, then add link and commit", () => {
		test("should work", async ({ page }) => {
			await addNewCategoryWithoutLink(page, "Cat4SubCategory");

			await page.getByRole("button", { name: "Add", exact: true }).click();
			await expect(page.getByRole("form")).toBeVisible();
			await page.locator("#a12-name-F1").fill("Cat 4");
			await page.locator("#a12-name-F1").blur();
			await page.getByRole("button", { name: "Save" }).click();

			await expect(page.getByLabel("List of categories").getByText("Cat 4", { exact: true })).toBeVisible();

			await linkToSubCategory(page, "Cat4SubCategory");

			await page.getByRole("button", { name: "Commit" }).click();
			await expect(page.getByRole("form")).not.toBeVisible();
		});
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
	const subCategoriesSection = dualPaneSectionByLabel(page, "contains");
	const candidates = subCategoriesSection.locator(Selector.CONTENT_BOX).filter({ hasText: "Available Elements" });
	const candidate = candidates.locator(Selector.TABLE_BODY_ROW).filter({ hasText: subCategoryName }).first();
	await candidate.locator(Selector.BUTTON).click();

	const links = subCategoriesSection.locator(Selector.CONTENT_BOX).filter({ hasText: "Selected Elements" });
	const link = links.locator(Selector.TABLE_BODY_ROW).filter({ hasText: subCategoryName }).first();
	await expect(link).toBeVisible();
}
