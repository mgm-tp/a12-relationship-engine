// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, type Page } from "@playwright/test";

import { Selector, Showcase } from "../../../support/utils.js";

// A different bundle than bundle-restore.spec.ts's "Akaco Bundle", to avoid parallel-worker contention on the same document.
const BUNDLE_NAME = "Gik Set";
const LINKED_PRODUCT_COUNT = 9;

test.describe("Product Bundle TableList — outer/edit-modal pagination isolation", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto(Showcase.BUNDLE_BINDINGS);
		await page.getByPlaceholder("Search").fill(BUNDLE_NAME);
		await page.getByRole("button", { name: "Search", exact: true }).click();
		await page.locator(Selector.TABLE_BODY_ROW).filter({ hasText: BUNDLE_NAME }).click();
		await page.getByLabel("Product (List)").click();
	});

	function outerSelectedProductsTableList(page: Page) {
		return page.getByRole("table").filter({ has: page.getByRole("columnheader", { name: "Quantity" }) });
	}

	function modalSelectedItemsBox(page: Page) {
		const overlayContentBox = `${Selector.MODAL_OVERLAY} ${Selector.CONTENT_BOX}`;

		return page.locator(overlayContentBox).filter({ hasText: "Selected Items" }).last();
	}

	async function openEditModal(page: Page) {
		await page.getByRole("button", { name: "Edit" }).click();
		await expect(page.getByRole("heading", { name: "Edit relationship links" })).toBeVisible();
	}

	async function closeEditModal(page: Page) {
		await page.locator(Selector.MODAL_OVERLAY).getByRole("button", { name: "Cancel", exact: true }).click();
	}

	function paginationCombobox(pane: ReturnType<typeof modalSelectedItemsBox>) {
		return pane.locator(Selector.PAGINATION).getByRole("combobox");
	}

	test("the edit modal uses its own smaller entries-per-page instead of the host table's", async ({ page }) => {
		const outerTable = outerSelectedProductsTableList(page);
		const outerRows = outerTable.locator(Selector.TABLE_BODY_ROW);

		await expect(outerRows).toHaveCount(LINKED_PRODUCT_COUNT);
		await expect(outerTable.locator(Selector.PAGINATION)).toHaveCount(0);

		await openEditModal(page);

		// The modal's own overview model has pagingSize 2, distinct from the host's 10.
		const modalPane = modalSelectedItemsBox(page);
		const combobox = paginationCombobox(modalPane);
		await expect(combobox).toHaveValue("1");
		await expect(modalPane.locator(Selector.TABLE_BODY_ROW)).toHaveCount(2);
		await expect(combobox.locator("option")).toHaveCount(5);

		await closeEditModal(page);
	});

	test("the modal's own pagination state does not leak back into the outer pane on Cancel", async ({ page }) => {
		const outerTable = outerSelectedProductsTableList(page);
		const outerRows = outerTable.locator(Selector.TABLE_BODY_ROW);
		// Captured, not hardcoded: the link query has no sort, so the page↔name mapping is not
		// stable across server boots. `allTextContents` does not wait, so wait for the loaded rows first.
		await expect(outerRows).toHaveCount(LINKED_PRODUCT_COUNT);
		const outerNamesBeforeModal = await outerRows.allTextContents();

		await openEditModal(page);

		const modalPane = modalSelectedItemsBox(page);
		const combobox = paginationCombobox(modalPane);
		await expect(combobox).toHaveValue("1");

		// Deliberately different from the outer pane's only page.
		await combobox.selectOption("5 / 5");
		await expect(combobox).toHaveValue("5");
		await expect(modalPane.locator(Selector.TABLE_BODY_ROW)).toHaveCount(1);

		await closeEditModal(page);

		await expect(outerRows).toHaveCount(LINKED_PRODUCT_COUNT);
		await expect(outerRows).toHaveText(outerNamesBeforeModal);
	});
});
