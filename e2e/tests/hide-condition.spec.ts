// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expect, test } from "@playwright/test";

import { Showcase } from "../support/utils";

test.describe.configure({ mode: "parallel" });

test.describe("hideCondition", () => {
	test.describe("Dropdown Selection", () => {
		test("should hide the Dropdown Selection when the hide condition is met", async ({ page }) => {
			await page.goto(Showcase.BUSINESS_PARTNER);
			await expect(page.getByText("Business Partner Overview")).toBeVisible();

			await page.getByText("Sundar Pichai").click();
			await expect(page.getByText("Natural Person")).toBeVisible();

			await expect(page.getByText("Postal Address", { exact: true })).toBeVisible();

			await page.getByText("no address required").click();

			await expect(page.getByText("Postal Address", { exact: true })).toBeHidden();
		});
	});
	test.describe("Dual Pane Selection", () => {
		test("should hide the Dual Pane Selection when the hide condition is met", async ({ page }) => {
			await page.goto(Showcase.BUSINESS_PARTNER);
			await expect(page.getByText("Business Partner Overview")).toBeVisible();

			await page.getByText("Sundar Pichai").click();
			await expect(page.getByText("Natural Person")).toBeVisible();

			await page.getByText("Locations (Dual)").click();

			await expect(page.getByText("Company Locations")).toBeVisible();

			await page.getByText("Postal address (Single)").click();

			await page.getByText("no address required").click();

			await page.getByText("Locations (Dual)").click();
			await expect(page.getByText("Company Locations")).toBeHidden();
		});
	});
	test.describe("Table List", () => {
		test("should hide the Table List when the hide condition is met", async ({ page }) => {
			await page.goto(Showcase.CONTRACT_CDM);
			await expect(page.getByText("ContractCDM Overview")).toBeVisible();

			await page.getByText("mgm technology partners GmbH").click();
			await expect(page.getByText("Simple CDM Prototype")).toBeVisible();

			await expect(page.getByText("Sundar Pichai")).toBeVisible();

			await page.getByText("hide co-insurers").click();

			await expect(page.getByText("Sundar Pichai")).toBeHidden();
		});
	});
});
