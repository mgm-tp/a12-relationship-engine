// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";

import { Showcase, Selector } from "../../../support/utils.js";

/** The available-categories query constrains accepted product types against `${Product-document, [/Properties/type]}`. */
test.describe("Category candidates follow the parent product's type (A12RE-309)", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto(Showcase.PRODUCT_BINDINGS);
		await expect(page.getByText("List of products")).toBeVisible();
		await page.getByText("Bakezdi Shirt").click();
		await page.getByText("CATEGORY (DUAL)").click();
		await expect(availablePane(page).getByRole("heading", { name: "Available categories" })).toBeVisible();
	});

	test("lists only categories accepting the product's type", async ({ page }) => {
		await expectEveryCandidateAccepts(page, "Apparel");
	});

	test("lists a category that accepts the type among several", async ({ page }) => {
		await selectProductType(page, "Accessory");

		// The column lists every accepted type, so the row naming the selected one is what proves the constraint matched.
		await expectEveryCandidateAccepts(page, "Accessory");
	});

	test("reloads the candidates when the type changes", async ({ page }) => {
		await expect(candidateRows(page).first()).toBeVisible();
		const apparelCategories = await candidateRows(page).allInnerTexts();

		await selectProductType(page, "Footwear");

		await expect(candidateRows(page).first()).toContainText("Footwear");
		expect(await candidateRows(page).allInnerTexts()).not.toEqual(apparelCategories);
		await expectEveryCandidateAccepts(page, "Footwear");
	});

	test("offers no candidates while the type is empty", async ({ page }) => {
		await expect(candidateRows(page).first()).toBeVisible();

		await page.getByRole("combobox", { name: "Product Type" }).selectOption("");

		// An empty parent field produces no variable, so the placeholder reaches the server as
		// written and matches no category.
		await expect(availablePane(page).getByText("No results found")).toBeVisible();
	});
});

function availablePane(page: Page) {
	return page
		.locator(`[data-role="layout-grid-column"]`)
		.filter({ has: page.getByRole("heading", { name: "Available categories" }) })
		.first();
}

function candidateRows(page: Page) {
	return availablePane(page).locator(Selector.TABLE_BODY_ROW);
}

async function expectEveryCandidateAccepts(page: Page, label: string) {
	await expect(candidateRows(page).first()).toBeVisible();

	for (const row of await candidateRows(page).all()) {
		await expect(row).toContainText(label);
	}
}

async function selectProductType(page: Page, label: string) {
	await page.getByRole("combobox", { name: "Product Type" }).selectOption({ label });
}
