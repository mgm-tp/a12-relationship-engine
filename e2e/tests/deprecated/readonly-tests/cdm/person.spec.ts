// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect } from "@playwright/test";

import { Showcase } from "../../support/utils";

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

		await page.getByText("Mark Zuckerberg").click();
		await expect(page.getByText("Natural Person CDM")).toBeVisible();

		await expect(page.locator("select[id^='a12-GenderPreProcessing']")).toHaveValue("");
		await expect(page.locator("select[id^='a12-Gender-include']")).toHaveValue("");
	});
});
