// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, type Locator } from "@playwright/test";

import { RowState, Selector, Showcase } from "../../../support/utils.js";

test.describe.configure({ mode: "parallel" });

// The modal pane's selected-items query declares no sort, so page through its pagination instead of assuming "Zut Shoes" is on page 1.
async function findRowAcrossPages(pane: Locator, rowText: string): Promise<Locator> {
	const combobox = pane.locator(Selector.PAGINATION).getByRole("combobox");
	await expect(combobox).toBeVisible();

	const pageOptions = combobox.locator("option");
	await expect.poll(() => pageOptions.count()).toBeGreaterThan(0);
	const pageCount = await pageOptions.count();

	for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
		if (pageNumber > 1) {
			const rowsBeforePageChange = await pane.getByRole("row").allTextContents();
			await combobox.selectOption(String(pageNumber));
			await expect(combobox).toHaveValue(String(pageNumber));
			await expect.poll(() => pane.getByRole("row").allTextContents()).not.toEqual(rowsBeforePageChange);
		}

		const row = pane.getByRole("row").filter({ hasText: rowText });

		if ((await row.count()) > 0) {
			return row;
		}
	}

	throw new Error(`"${rowText}" not found across ${pageCount} pages of the Selected Items pane`);
}

test.describe("Bundle restore - link document data preservation (non-CDM)", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto(Showcase.BUNDLE_BINDINGS);
	});

	test("restores a persisted removed product link (Bundle -> Product)", async ({ page }) => {
		await page.getByText("Akaco Bundle").click();
		await page.getByLabel("Product (List)").click();

		// Assert Zut Shoes is visible in inline product list with Quantity 98
		const listTable = page.getByRole("table").filter({ has: page.getByRole("columnheader", { name: "Quantity" }) });
		await expect(listTable.getByRole("row").filter({ hasText: "Zut Shoes" })).toContainText("98");

		// Open the edit modal
		await page.getByRole("button", { name: "Edit" }).click();
		await expect(page.getByRole("heading", { name: "Edit relationship links" })).toBeVisible();

		// Locate the Selected Items table within the modal overlay
		const overlayContentBoxSelector = `${Selector.MODAL_OVERLAY} ${Selector.CONTENT_BOX}`;
		const selectedItems = page.locator(overlayContentBoxSelector).filter({ hasText: "Selected Items" }).last();
		const zutRow = await findRowAcrossPages(selectedItems, "Zut Shoes");
		await expect(zutRow).toBeVisible();
		await expect(zutRow).toContainText("98");

		// Remove — non-CDM keeps link-document data visible in the pending-removal row
		await zutRow.locator("button").filter({ hasText: "remove_circle" }).click();
		await expect(zutRow).toContainText("98");
		await RowState.expectPendingRemoval(zutRow);

		// Restore — a deletion captures the link's document, so a server-loaded link is restorable. The row then
		// carries no pending-change styling: the link is back to the state the server already holds.
		await zutRow.locator("button").filter({ hasText: "add_circle" }).click();
		await expect(zutRow).toContainText("98");
		await RowState.expectNoPendingChange(zutRow);

		// Cancel to avoid backend persistence (readonly test)
		await page.getByRole("button", { name: "Cancel" }).click();
		await expect(page.getByRole("heading", { name: "Edit relationship links" })).not.toBeVisible();
	});
});
