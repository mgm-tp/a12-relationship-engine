// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expect, test } from "@playwright/test";

import { Selector, Showcase } from "../../../support/utils";

test.describe.configure({ mode: "parallel" });

test.describe("Standalone Relationship UI", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto(Showcase.STANDALONE_RELATIONSHIP);
		await expect(page.getByText("List of products")).toBeVisible();
	});

	test("When press the Add button", async ({ page }) => {
		await page.getByRole("button", { name: "Add" }).click();
		await expect(page.getByText("Please select variant")).toBeVisible();
		await page.locator(`${Selector.MODAL_OVERLAY}`).getByText("Product").click();
		await expect(page.getByText("Standalone Relationship UI")).toBeVisible();
		// Note: cannot create by this way because the required fields of the product are not filled
	});

	test("Add link to existing document should work as the relationship in form", async ({ page }) => {
		await page.getByText("Running shoes").click();
		await expect(page.getByText("Standalone Relationship UI")).toBeVisible();

		const candidates = page.locator(Selector.CONTENT_BOX).filter({ hasText: "Available Elements" }).last();
		const candidate = candidates.locator(Selector.TABLE_BODY_ROW).filter({ hasText: "Adidas" });
		await expect(candidate.getByRole("button")).not.toBeDisabled();
		await candidate.locator(Selector.BUTTON).click();

		await expect(page.getByText("Edit relationship")).toBeVisible();
		await page.getByLabel("Manufacturing Site").fill("local");
		await page.getByRole("button", { name: "OK" }).click();

		const links = page.locator(Selector.CONTENT_BOX).filter({ hasText: "Selected Elements" }).last();
		const link = links.locator(Selector.TABLE_BODY_ROW).filter({ hasText: "Adidas" });
		await expect(link).toBeVisible();
		await expect(candidate.getByRole("button")).toBeDisabled();

		await page.getByRole("button", { name: "Submit" }).click();
		await expect(page.getByText("Standalone Relationship UI")).not.toBeVisible();

		// reload to see the link is added
		await page.getByText("Running shoes").click();
		await expect(page.getByText("Standalone Relationship UI")).toBeVisible();
		await expect(candidate.getByRole("button")).toBeDisabled();
		await expect(link).toBeVisible();
		await page.getByRole("button", { name: "Cancel" }).click();

		// check with the brand showcase
		await page.locator(Selector.MENU_ITEM, { hasText: "Relationships" }).click();
		await page.locator(Selector.MENU_ITEM, { hasText: "Form" }).click();
		await page.locator(Selector.MENU_ITEM, { hasText: "Brand" }).click();
		await expect(page.getByText("List of brands")).toBeVisible();
		await page.getByText("Adidas").click();
		await expect(page.getByText("Brand", { exact: true })).toBeVisible();
		await expect(
			page
				.locator(Selector.CONTENT_BOX)
				.filter({ hasText: "Selected products" })
				.locator(Selector.TABLE_BODY_ROW)
				.filter({ hasText: /Running shoes.*110.*local/ })
		).toBeVisible();
	});
});
