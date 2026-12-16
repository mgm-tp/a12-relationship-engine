// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect } from "@playwright/test";
import type { Locator } from "@playwright/test";

import { Selector, Showcase } from "../../support/utils.js";

test.describe.configure({ mode: "parallel" });

async function clickNameHeaderAndExpectSorted(table: Locator, direction: "ascending" | "descending") {
	const nameHeader = table.locator(Selector.TABLE_HEADER_CELL).filter({ hasText: "Name" }).first();
	await nameHeader.click();
	await expect(nameHeader).toHaveAttribute("aria-sort", direction);

	const columnIndex = await nameHeader.getAttribute("aria-colindex");
	// The DataTable marks no body cell with `aria-colindex`, so match the cells by position.
	const nameCells = table.locator(`${Selector.TABLE_BODY_ROW} > ${Selector.TABLE_BODY_CELL}:nth-child(${columnIndex})`);

	// Compare first letters only: the backend orders full names by a collation that differs from JS string order.
	await expect(async () => {
		const initials = (await nameCells.allTextContents()).map(function toInitial(name) {
			return name.trim().charAt(0).toLowerCase();
		});
		const sortedInitials = initials.toSorted();
		expect(initials).toEqual(direction === "ascending" ? sortedInitials : sortedInitials.toReversed());
		expect(new Set(initials).size).toBeGreaterThan(1);
	}).toPass();
}

test.describe("DualPane search smoke tests — Brand showcase", { tag: "@smoke" }, () => {
	test.beforeEach(async ({ page }) => {
		await page.goto(Showcase.BRAND_BINDINGS);
		await expect(page.getByText("List of brands")).toBeVisible();
		await page.getByText("AMR Corporation").click();
		await expect(page.getByRole("heading", { name: "Brand", exact: true })).toBeVisible();
	});

	test("DualPane candidate search filters results (Brand showcase)", async ({ page }) => {
		await page.getByText("Product (Dual)").click();

		const availableProducts = page.locator(Selector.CONTENT_BOX).filter({ hasText: "Available products" }).last();
		await expect(availableProducts).toBeVisible();

		// Wait for the initial candidate rows to load, then count them
		const firstRow = availableProducts.locator(Selector.TABLE_BODY_ROW).first();
		await expect(firstRow).toBeVisible();
		const totalRows = await availableProducts.locator(Selector.TABLE_BODY_ROW).count();

		// Filter by "Bel" — expects "Bel Shoes" in results with fewer rows than full list
		await availableProducts.getByPlaceholder("Search").fill("Bel");
		await availableProducts.getByRole("button", { name: "Search", exact: true }).click();

		await expect(availableProducts.locator(Selector.TABLE_BODY_ROW).filter({ hasText: "Bel Shoes" })).toBeVisible();
		const filteredRows = await availableProducts.locator(Selector.TABLE_BODY_ROW).count();
		expect(filteredRows).toBeLessThan(totalRows);

		// Clear search — full list should return
		await availableProducts.getByPlaceholder("Search").clear();
		await availableProducts.getByRole("button", { name: "Search", exact: true }).click();

		await expect(availableProducts.locator(Selector.TABLE_BODY_ROW)).toHaveCount(totalRows);
	});

	test("DualPane candidate search in TableList edit modal (Brand showcase)", async ({ page }) => {
		await page.getByLabel("Product (List)").click();
		await page.getByRole("button", { name: "Edit" }).click();

		const overlayContentBox = `${Selector.MODAL_OVERLAY} ${Selector.CONTENT_BOX}`;
		await expect(page.locator(overlayContentBox).getByText("Edit relationship")).toBeVisible();

		const candidates = page.locator(overlayContentBox).filter({ hasText: "Available products" }).last();

		await candidates.getByPlaceholder("Search").fill("Ofupuva");
		await candidates.getByRole("button", { name: "Search", exact: true }).click();

		await expect(candidates.locator(Selector.TABLE_BODY_ROW).filter({ hasText: "Ofupuva Shoes" })).toBeVisible();
		await expect(candidates.locator(Selector.TABLE_BODY_ROW)).toHaveCount(1);
	});
});

test.describe("Sort smoke tests — Product overview", { tag: "@smoke" }, () => {
	test.beforeEach(async ({ page }) => {
		await page.goto(Showcase.PRODUCT_BINDINGS);
		await expect(page.getByText("List of products")).toBeVisible();
	});

	test("overview table sort toggles on Name column header click (Product showcase)", async ({ page }) => {
		const overviewTable = page.locator(Selector.CONTENT_BOX).filter({ hasText: "List of products" }).last();
		const rows = overviewTable.locator(Selector.TABLE_BODY_ROW);

		await expect(rows.first()).toBeVisible();
		const initialFirstText = (await rows.first().textContent())?.trim() ?? "";
		expect(initialFirstText).not.toBe("");

		await overviewTable.locator(Selector.TABLE_HEADER_CELL).filter({ hasText: "Name" }).first().click();

		// Assert the first row changed, indicating the sort order toggled
		await expect(async () => {
			const currentText = (await rows.first().textContent())?.trim() ?? "";
			expect(currentText).not.toBe(initialFirstText);
		}).toPass();
	});
});

test.describe("Sort smoke tests — Brand DualPane", { tag: "@smoke" }, () => {
	test.beforeEach(async ({ page }) => {
		await page.goto(Showcase.BRAND_BINDINGS);
		await expect(page.getByText("List of brands")).toBeVisible();
		await page.getByText("AMR Corporation").click();
		await expect(page.getByRole("heading", { name: "Brand", exact: true })).toBeVisible();
	});

	test("DualPane candidate sort changes order on header click", async ({ page }) => {
		await page.getByText("Product (Dual)").click();

		const availableProducts = page.locator(Selector.CONTENT_BOX).filter({ hasText: "Available products" }).last();
		await expect(availableProducts).toBeVisible();

		await expect(availableProducts.locator(Selector.TABLE_BODY_ROW).first()).toBeVisible();

		await clickNameHeaderAndExpectSorted(availableProducts, "ascending");
		await clickNameHeaderAndExpectSorted(availableProducts, "descending");
	});
});
