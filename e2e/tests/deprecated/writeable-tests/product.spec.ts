// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect } from "@playwright/test";

import { seed } from "../../../support/command";
import { Selector, Showcase } from "../support/utils";

test.describe.configure({ mode: "parallel" });

test.describe("Product bindings", () => {
	test.beforeAll(seed);
	test.beforeEach(async ({ page }) => {
		await page.goto(Showcase.PRODUCT_BINDINGS);
		await expect(page.getByText("List of products")).toBeVisible();
		await page.getByText("Bel Shoes").click();
		await expect(page.getByText("Product", { exact: true })).toBeVisible();
	});

	test.describe("Create a new product and link to a brand by using the Save button", () => {
		test("The candidate and link list should be loaded properly (A12RE-178)", async ({ page }) => {
			await page.getByRole("button", { name: "Add", exact: true }).click();
			await expect(page.getByText("Please select variant")).toBeVisible();
			await page.locator(`${Selector.MODAL_OVERLAY}`).getByText("Product").click();

			await expect(page.getByRole("form")).toBeVisible();
			await page.getByLabel("Brand (Dual)").click();
			await page.locator(`input[id^='a12-name']`).fill("New Product");

			const brandName = "VF Corporation";
			const candidates = page.locator(Selector.CONTENT_BOX).filter({ hasText: "Available Elements" }).last();
			const candidate = candidates.locator(Selector.TABLE_BODY_ROW).filter({ hasText: brandName }).first();
			await expect(candidate.getByRole("button")).not.toBeDisabled();
			await candidate.locator(Selector.BUTTON).click();

			await expect(page.getByText("Edit relationship")).toBeVisible();
			await page.getByLabel("Manufacturing Site").fill("local");
			await page.getByRole("button", { name: "OK" }).click();

			const links = page.locator(Selector.CONTENT_BOX).filter({ hasText: "Selected Elements" }).last();
			const link = links.locator(Selector.TABLE_BODY_ROW).filter({ hasText: brandName }).first();
			await expect(link).toBeVisible();

			await page.getByRole("button", { name: "Save" }).click();
			await expect(page.locator(Selector.PROGRESS_INDICATOR)).toBeVisible();
			await expect(page.locator(Selector.PROGRESS_INDICATOR)).not.toBeVisible();

			// after saving, "Puma" should be disabled in the list candidate, and visible in list link
			await expect(candidate.getByRole("button")).toBeDisabled();
			await expect(link).toBeVisible();

			await page.getByRole("button", { name: "Commit" }).click();
			await expect(page.getByRole("form")).not.toBeVisible();

			await page.getByPlaceholder("Search").fill("New Product");
			await page.getByRole("button", { name: "Search", exact: true }).click();
			await expect(page.getByText("New Product", { exact: true }).first()).toBeVisible();
		});
	});
});
