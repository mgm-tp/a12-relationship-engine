// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, type Page } from "@playwright/test";

import { Showcase, Selector } from "../../../support/utils.js";

test.describe.configure({ mode: "parallel" });

/** The brand query model pages below its candidate count, so the dropdown offers "Load More". */
test.describe("Dropdown Load More — non-CDM (Product)", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto(Showcase.PRODUCT_BINDINGS);
		await expect(page.getByText("List of products")).toBeVisible();
		await page.getByText("Bel Shoes").click();
		await expect(page.getByText("Product", { exact: true })).toBeVisible();
	});

	function loadMore(page: Page) {
		return page.getByRole("link", { name: "Load More" });
	}

	function items(page: Page) {
		return page.locator(Selector.DROPDOWN_ITEM);
	}

	/** Clicks "Load More" until every entry is loaded. */
	async function loadAllPages(page: Page) {
		while ((await loadMore(page).count()) > 0) {
			const loadedBefore = await items(page).count();
			await loadMore(page).click();
			await expect(async () => {
				expect(await items(page).count()).toBeGreaterThan(loadedBefore);
			}).toPass();
		}
	}

	test("appends the next page instead of replacing the loaded one", async ({ page }) => {
		await page.locator(Selector.AUTOCOMPLETE_INPUT).click();
		await expect(loadMore(page)).toBeVisible();
		const firstPageCount = await items(page).count();
		expect(firstPageCount).toBeGreaterThan(0);

		await loadMore(page).click();
		await expect(async () => {
			expect(await items(page).count()).toBeGreaterThan(firstPageCount);
		}).toPass();
	});

	test("stops offering more once every entry is loaded", async ({ page }) => {
		await page.locator(Selector.AUTOCOMPLETE_INPUT).click();
		await expect(loadMore(page)).toBeVisible();

		await loadAllPages(page);

		await expect(loadMore(page)).toHaveCount(0);
		expect(await items(page).count()).toBeGreaterThan(0);
	});

	test("keeps the loaded pages when the dropdown is reopened", async ({ page }) => {
		const input = page.locator(Selector.AUTOCOMPLETE_INPUT);
		await input.click();
		await expect(loadMore(page)).toBeVisible();
		const firstPageCount = await items(page).count();

		await loadMore(page).click();
		await expect(async () => {
			expect(await items(page).count()).toBeGreaterThan(firstPageCount);
		}).toPass();
		const loadedCount = await items(page).count();

		await page.keyboard.press("Escape");
		await expect(items(page)).toHaveCount(0);
		await input.click();

		// Reopening must not search again — settle past the search debounce before asserting.
		await page.waitForTimeout(1500);
		await expect(items(page)).toHaveCount(loadedCount);
	});

	test("loads the candidates again when the product is reselected", async ({ page }) => {
		const input = page.locator(Selector.AUTOCOMPLETE_INPUT);
		await input.click();
		await expect(loadMore(page)).toBeVisible();
		expect(await items(page).count()).toBeGreaterThan(0);
		await page.keyboard.press("Escape");

		// The list stays on screen next to the form; reselecting re-initialises the activity
		// while the dropdown stays mounted, so its empty data holder has to be loaded again.
		await page.getByText("Bel Shoes").click();
		await expect(page.getByText("Product", { exact: true })).toBeVisible();

		await input.click();
		await expect(loadMore(page)).toBeVisible();
		expect(await items(page).count()).toBeGreaterThan(0);
	});
});
