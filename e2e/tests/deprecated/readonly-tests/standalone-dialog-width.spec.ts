// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect } from "@playwright/test";

import { Selector, Showcase } from "../support/utils";

test.describe.configure({ mode: "parallel" });

test.describe("Brand Product (List) — edit dialog width", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto(Showcase.BRAND_BINDINGS);
		await expect(page.getByText("List of brands")).toBeVisible();
		await page.getByText("AMR Corporation").click();
		await expect(page.getByRole("heading", { name: "Brand", exact: true })).toBeVisible();
	});

	// editDialogWidth "900px" in TableList props, no editDialogMaxWidth
	// maxWidth should fall back to editDialogWidth when editDialogMaxWidth is absent.
	// viewport 1600px > 900px → dialog must be capped at 900px
	test("TableList editDialog uses editDialogWidth as maxWidth fallback when editDialogMaxWidth is absent", async ({
		page
	}) => {
		await page.setViewportSize({ width: 1600, height: 900 });

		await page.getByLabel("Product (List)").click();
		await page.getByRole("button", { name: "Edit" }).click();

		const overlayContentBox = `${Selector.MODAL_OVERLAY} ${Selector.CONTENT_BOX}`;
		await expect(page.locator(overlayContentBox).getByText("Edit relationship")).toBeVisible();

		const dialog = page.locator(Selector.MODAL_OVERLAY).filter({ hasText: "Edit relationship" }).locator("> *").first();

		expect((await dialog.boundingBox())?.width).toEqual(900);
	});
});
