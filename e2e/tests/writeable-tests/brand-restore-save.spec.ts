// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, type Locator, type Page } from "@playwright/test";

import { seed } from "../../support/command.js";
import { RowState, Selector, Showcase } from "../../support/utils.js";

// ProductBrand is the relationship to use here: it sets "duplicatesAllowed": false, so a save that carries both
// a deletion and a creation of the same link is rejected by DataServices instead of silently duplicating it.

const OVERLAY_CONTENT_BOX = `${Selector.MODAL_OVERLAY} ${Selector.CONTENT_BOX}`;
const PRODUCT = "Ac Kit";

test.describe("Brand restore - saving a restored persisted link (A12RE-333)", () => {
	// The second test edits the link the first one saves.
	test.describe.configure({ mode: "serial" });

	test.beforeAll(seed);
	test.beforeEach(async ({ page }) => {
		await openBrandProducts(page);
	});

	async function openBrandProducts(page: Page) {
		await page.goto(Showcase.BRAND_BINDINGS);
		await expect(page.getByText("List of brands")).toBeVisible();
		await page.getByText("AMR Corporation").click();
		await page.getByLabel("Product (List)").click();
	}

	function selectedItems(page: Page) {
		return page.locator(OVERLAY_CONTENT_BOX).filter({ hasText: "Selected Items" }).last();
	}

	async function openEditModal(page: Page) {
		await page.getByRole("button", { name: "Edit" }).click();
		await expect(page.locator(OVERLAY_CONTENT_BOX).getByText("Edit relationship")).toBeVisible();
	}

	// A completed save leaves the form and returns to the brand list. A save the server rejects leaves the form
	// open with its pending changes, which is the visible half of the defect.
	async function saveOuterForm(page: Page) {
		await page.getByRole("button", { name: "OK" }).click();
		await expect(page.getByText("Edit relationship")).not.toBeVisible();
		await page.getByRole("button", { name: "Save", exact: true }).click();
		await expect(page.getByText("List of brands")).toBeVisible();
	}

	test("outer Save after restoring a persisted product link succeeds and keeps one link", async ({ page }) => {
		await openEditModal(page);

		const candidates = page.locator(OVERLAY_CONTENT_BOX).filter({ hasText: "Available products" }).last();
		await candidates.getByPlaceholder("Search").fill(PRODUCT);
		await candidates.getByRole("button", { name: "Search", exact: true }).click();
		await candidates.locator(Selector.TABLE_BODY_ROW).filter({ hasText: PRODUCT }).locator(Selector.BUTTON).click();
		await expect(page.getByText("Additional properties")).toBeVisible();
		await page.getByLabel("Manufacturing Site").fill("local");
		await page.getByRole("button", { name: "OK" }).click();

		await saveOuterForm(page);

		// The link is now on the server. Removing and restoring it must leave the relationship exactly as saved.
		await openBrandProducts(page);
		await openEditModal(page);

		const linkRow = selectedItems(page).locator(Selector.TABLE_BODY_ROW).filter({ hasText: PRODUCT });
		await expect(linkRow).toBeVisible();
		await linkRow.locator("button").filter({ hasText: "remove_circle" }).click();
		await linkRow.locator("button").filter({ hasText: "add_circle" }).click();

		await expect(linkRow).toBeVisible();
		await RowState.expectNoPendingChange(linkRow);

		await saveOuterForm(page);

		await openBrandProducts(page);
		await openEditModal(page);
		await expect(selectedItems(page).locator(Selector.TABLE_BODY_ROW).filter({ hasText: PRODUCT })).toHaveCount(1);
	});

	test("an edit made before removing and restoring a persisted link is saved", async ({ page }) => {
		await openEditModal(page);

		const linkRow = selectedItems(page).locator(Selector.TABLE_BODY_ROW).filter({ hasText: PRODUCT });
		await editManufacturingSite(page, linkRow, "remote");
		await linkRow.locator("button").filter({ hasText: "remove_circle" }).click();
		await linkRow.locator("button").filter({ hasText: "add_circle" }).click();

		await saveOuterForm(page);

		await openBrandProducts(page);
		await openEditModal(page);
		await linkRow.getByRole("button", { name: "Edit additional properties" }).click();
		await expect(page.getByLabel("Manufacturing Site")).toHaveValue("remote");
	});

	async function editManufacturingSite(page: Page, linkRow: Locator, value: string) {
		await linkRow.getByRole("button", { name: "Edit additional properties" }).click();
		await expect(page.getByText("Additional properties")).toBeVisible();
		await page.getByLabel("Manufacturing Site").fill(value);
		await page.getByRole("button", { name: "OK" }).click();
		await expect(page.getByText("Additional properties")).not.toBeVisible();
	}
});
