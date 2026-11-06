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

import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";

import { Showcase, Selector } from "../../../support/utils.js";

/** The manual counterpart of `parent-field-query-variable.spec.ts`: this entry registers no reload saga. */
test.describe("Category candidates reload on demand (A12RE-309)", () => {
	// The tab bar needs the extra width here, or "Category (Dual)" collapses into the overflow menu.
	test.use({ viewport: { width: 1800, height: 1000 } });

	test.beforeEach(async ({ page }) => {
		await page.goto(Showcase.CUSTOMIZATION_PARENT_FIELD);
		await expect(page.getByText("List of products")).toBeVisible();
		await page.getByText("Bakezdi Shirt").click();
		await page.getByText("CATEGORY (DUAL)").click();
		await expect(availablePane(page).getByRole("heading", { name: "Available categories" })).toBeVisible();
		await expect(candidateRows(page).first()).toBeVisible();
	});

	test("offers no reload while the list matches the product's type", async ({ page }) => {
		await expect(reloadButton(page)).toBeDisabled();
	});

	// The candidate query names the product's type and nothing else.
	test("offers no reload when a field no query references changes", async ({ page }) => {
		await page.getByRole("textbox", { name: "Name" }).fill("Bakezdi Shirt renamed");

		await expect(reloadButton(page)).toBeDisabled();
	});

	test("keeps the loaded candidates when the type changes, and offers the reload", async ({ page }) => {
		const loadedCandidates = await candidateRows(page).allInnerTexts();

		await selectProductType(page, "Footwear");

		await expect(reloadButton(page)).toBeEnabled();
		expect(await candidateRows(page).allInnerTexts()).toEqual(loadedCandidates);
	});

	test("re-runs the candidate query when the button is pressed", async ({ page }) => {
		await selectProductType(page, "Footwear");

		// Registered after the initial load, so only the button's own request is counted.
		let candidateQueries = 0;
		await page.route("**/api/v2/rpc", async (route) => {
			if (route.request().postData()?.includes("/Properties/acceptedProductTypes/value")) {
				candidateQueries++;
			}

			await route.continue();
		});

		await reloadButton(page).click();

		await expect.poll(() => candidateQueries).toBeGreaterThan(0);
		await expect(candidateRows(page).first()).toContainText("Footwear");
	});

	test("offers no further reload once the list is up to date again", async ({ page }) => {
		await selectProductType(page, "Footwear");
		await reloadButton(page).click();

		await expect(candidateRows(page).first()).toContainText("Footwear");
		await expect(reloadButton(page)).toBeDisabled();
	});
});

function reloadButton(page: Page) {
	return page.getByRole("button", { name: "Reload categories" });
}

function availablePane(page: Page) {
	return page
		.locator(`[data-role="layout-grid-column"]`)
		.filter({ has: page.getByRole("heading", { name: "Available categories" }) })
		.first();
}

function candidateRows(page: Page) {
	return availablePane(page).locator(Selector.TABLE_BODY_ROW);
}

async function selectProductType(page: Page, label: string) {
	await page.getByRole("combobox", { name: "Product Type" }).selectOption({ label });
}
