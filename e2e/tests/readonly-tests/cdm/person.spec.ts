// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect } from "@playwright/test";

import { Showcase } from "../../../support/utils.js";

test.describe("Natural Person CDM", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto(Showcase.BUSINESS_PARTNER_CDM);
	});

	test("should open existing person and have dependency computation run correctly", async ({ page }) => {
		await expect(page.getByText("Business Partner CDM Overview")).toBeVisible();
		await page.getByText("Sundar Pichai").click();
		await expect(page.getByText("Natural Person CDM")).toBeVisible();

		await expect(page.locator("select[id^='a12-GenderPreProcessing']")).toHaveValue("1");
		await expect(page.locator("select[id^='a12-Gender-include']")).toHaveValue("1");

		// Switching records prompts nothing: the computation wrote the Gender values, not the user,
		// so the activity is still clean.
		await page.getByText("Mark Zuckerberg").click();
		await expect(page.getByText("Natural Person CDM")).toBeVisible();

		await expect(page.locator("select[id^='a12-GenderPreProcessing']")).toHaveValue("");
		await expect(page.locator("select[id^='a12-Gender-include']")).toHaveValue("");
	});

	// Replacing a single-selection link must be atomic, otherwise the
	// computation pass between remove and add re-creates the placeholder link
	test("should show the picked postal address immediately on a new person", async ({ page }) => {
		await expect(page.getByText("Business Partner CDM Overview")).toBeVisible();
		await page.getByRole("button", { name: "Add" }).click();
		await page.getByText("Natural Person").click();
		await expect(page.getByText("Natural Person CDM")).toBeVisible();

		const dropdownInput = page.locator(`[data-role='autocomplete'] input`);
		await expect(dropdownInput).toHaveValue("");

		await dropdownInput.click();
		await page
			.locator(`[data-role='dropdown-item']`)
			.filter({ has: page.getByText("Taunusstrasse") })
			.click();
		await expect(dropdownInput).toHaveValue("Taunusstrasse");
		await expect(page.locator(`input[id^='a12-city']`)).toHaveValue("Munich");

		await dropdownInput.click();
		await page
			.locator(`[data-role='dropdown-item']`)
			.filter({ has: page.getByText("Markt") })
			.click();
		await expect(dropdownInput).toHaveValue("Markt");
		await expect(page.locator(`input[id^='a12-city']`)).toHaveValue("Aachen");

		// re-selecting the same candidate must be a no-op (no duplicate link)
		await dropdownInput.click();
		await page
			.locator(`[data-role='dropdown-item']`)
			.filter({ has: page.getByText("Markt") })
			.click();
		await expect(dropdownInput).toHaveValue("Markt");
		await expect(page.locator(`input[id^='a12-city']`)).toHaveValue("Aachen");

		await page.getByRole("button", { name: "Cancel" }).click();
	});
});
