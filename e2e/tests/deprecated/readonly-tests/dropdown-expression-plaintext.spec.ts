// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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
