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

import { Selector, Showcase } from "../support/utils";

const AUTOCOMPLETE_INPUT = "[data-role='autocomplete'] input";
const DROPDOWN_ITEM = "[data-role='dropdown-item']";

/** Seeded brand name containing an ampersand; both single-selection overviews label via an expression column. */
const BRAND_NAME = "The Black & Decker Corporation";

test.describe("Single selection expression labels (A12RE-293)", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto(Showcase.PRODUCT_BINDINGS);
		await expect(page.getByText("List of products")).toBeVisible();
		await page.getByText("Bel Shoes").click();
		await expect(page.getByText("Product", { exact: true })).toBeVisible();
	});

	function searchBrand(page: Page) {
		return page.locator(DROPDOWN_ITEM).filter({ hasText: "Black" });
	}

	test("dropdown item shows the ampersand unescaped", async ({ page }) => {
		await page.locator(AUTOCOMPLETE_INPUT).click();
		await page.locator(AUTOCOMPLETE_INPUT).fill("Black");

		await expect(searchBrand(page).locator(Selector.DROPDOWN_TEXT)).toHaveText(BRAND_NAME);
	});

	test("selected input value shows the ampersand unescaped", async ({ page }) => {
		await page.locator(AUTOCOMPLETE_INPUT).click();
		await page.locator(AUTOCOMPLETE_INPUT).fill("Black");
		await searchBrand(page).click();

		await expect(page.locator(AUTOCOMPLETE_INPUT)).toHaveValue(BRAND_NAME);
	});
});
