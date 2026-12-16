// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect } from "@playwright/test";

import { Showcase, Selector } from "../../../support/utils.js";

test.describe.configure({ mode: "parallel" });

const DROPDOWN_HINT = `[data-role="dropdown-hint"]`;

test.describe("Dropdown field-reference search restriction (A12RE-278)", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto(Showcase.PRODUCT_BINDINGS);
		await expect(page.getByText("List of products")).toBeVisible();
		await page.getByText("Bakezdi Shirt").click();
		await expect(page.getByText("Product", { exact: true })).toBeVisible();
	});

	test("dropdown search by brand name returns matching results", async ({ page }) => {
		await page.locator(Selector.AUTOCOMPLETE_INPUT).click();
		await page.locator(Selector.AUTOCOMPLETE_INPUT).fill("AMR");

		await expect(page.locator(Selector.DROPDOWN_ITEM).first()).toBeVisible();
		await expect(page.locator(Selector.DROPDOWN_ITEM)).toHaveCount(1);
		await expect(page.locator(Selector.DROPDOWN_TEXT).first()).toContainText("AMR Corporation");
		await expect(page.locator(DROPDOWN_HINT)).toContainText("1 of 1");
	});

	test("dropdown search by taxId returns no results (field reference restriction)", async ({ page }) => {
		await page.locator(Selector.AUTOCOMPLETE_INPUT).click();
		await page.locator(Selector.AUTOCOMPLETE_INPUT).fill("309");

		await expect(page.locator(DROPDOWN_HINT)).toContainText("0 of 0");
		await expect(page.locator(Selector.DROPDOWN_ITEM)).toHaveCount(0);
	});

	test("dropdown shows min-chars hint when below threshold", async ({ page }) => {
		await page.locator(Selector.AUTOCOMPLETE_INPUT).click();
		await page.locator(Selector.AUTOCOMPLETE_INPUT).fill("AM");

		await expect(page.locator(DROPDOWN_HINT)).toContainText("Enter at least 3 characters");
		await expect(page.locator(Selector.DROPDOWN_ITEM)).toHaveCount(0);
	});
});
