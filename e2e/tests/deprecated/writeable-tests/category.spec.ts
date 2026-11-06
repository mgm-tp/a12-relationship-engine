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
