// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect } from "@playwright/test";

import { seed } from "../../support/command.js";
import { Showcase } from "../../support/utils.js";

test.describe("Product Tags multiselect", () => {
	test.beforeAll(seed);
	test.beforeEach(async ({ page }) => {
		await page.goto(Showcase.PRODUCT_BINDINGS);
		await expect(page.getByText("List of products")).toBeVisible();
		await page.getByText("Bel Shoes").click();
		await expect(page.getByText("Product", { exact: true })).toBeVisible();
	});

	test("Selecting a multiselect value persists after Save/Commit/reload (A12RE-304)", async ({ page }) => {
		const saveButton = page.getByRole("button", { name: "Save" });
		await expect(saveButton).toBeDisabled();

		await page.getByRole("checkbox", { name: "Electronics" }).check();

		await expect(saveButton).not.toBeDisabled();
		await saveButton.click();
		await page.getByRole("button", { name: "Commit" }).click();
		await expect(page.getByRole("form")).not.toBeVisible();

		await page.getByText("Bel Shoes").click();
		await expect(page.getByText("Product", { exact: true })).toBeVisible();
		await expect(page.getByRole("checkbox", { name: "Electronics" })).toBeChecked();
	});

	test("Deselecting all multiselect values persists as empty after Save/Commit/reload (A12RE-304)", async ({
		page
	}) => {
		await page.getByRole("checkbox", { name: "Electronics" }).check();
		await page.getByRole("checkbox", { name: "Furniture" }).check();
		await page.getByRole("button", { name: "Save" }).click();
		await page.getByRole("button", { name: "Commit" }).click();
		await expect(page.getByRole("form")).not.toBeVisible();

		await page.getByText("Bel Shoes").click();
		await expect(page.getByText("Product", { exact: true })).toBeVisible();
		await expect(page.getByRole("checkbox", { name: "Electronics" })).toBeChecked();
		await expect(page.getByRole("checkbox", { name: "Furniture" })).toBeChecked();

		await page.getByRole("checkbox", { name: "Electronics" }).uncheck();
		await page.getByRole("checkbox", { name: "Furniture" }).uncheck();
		await page.getByRole("button", { name: "Save" }).click();
		await page.getByRole("button", { name: "Commit" }).click();
		await expect(page.getByRole("form")).not.toBeVisible();

		await page.getByText("Bel Shoes").click();
		await expect(page.getByText("Product", { exact: true })).toBeVisible();
		await expect(page.getByRole("checkbox", { name: "Electronics" })).not.toBeChecked();
		await expect(page.getByRole("checkbox", { name: "Furniture" })).not.toBeChecked();
	});
});
