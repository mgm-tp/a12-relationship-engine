// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect } from "@playwright/test";

import { seed } from "../../../support/command";
import { Selector, Showcase } from "../support/utils";

test.describe("Business Partner CDM", () => {
	test.beforeAll(seed);
	test.beforeEach(async ({ page }) => {
		await page.goto(Showcase.BUSINESS_PARTNER_CDM);
	});

	test("Add new Legal Entity CDM with new ", async ({ page }) => {
		await page.getByRole("button", { name: "Add" }).click();
		await expect(page.getByText("Please select variant")).toBeVisible();
		await page.getByText("Legal Entity").click();

		await expect(page.getByText("Legal Entity CDM")).toBeVisible();
		await page.locator(`input[id^='a12-id']`).fill("BDY3476");
		await page.locator(`input[id^='a12-name']`).fill("John Doe");
		await page.locator(`input[id^='a12-register']`).fill("123456");

		// Add Postal Address
		await page.getByRole("button", { name: "Add Postal Address" }).click();
		await page.locator(`input[id^='a12-country']`).fill("Vietnam");
		await page.locator(`input[id^='a12-city']`).fill("Da Nang");
		await page.locator(`input[id^='a12-street']`).fill("Quang Trung");
		await page.getByLabel("Address").getByRole("button", { name: "Save" }).click();

		await page.getByLabel("Legal Entity CDM").getByRole("button", { name: "Save" }).click();

		await expect(page.getByText("John Doe")).toBeVisible();
	});

	test("CRUD CDM links without duplicated allowed", async ({ page }) => {
		await expect(page.getByText("Business Partner CDM Overview")).toBeVisible();
		await page.getByText("Mark Zuckerberg").click();
		await expect(page.getByText("Natural Person CDM")).toBeVisible();

		await page.getByRole("button", { name: "Edit", exact: true }).click(); //Edit/Add link to company location
		await expect(page.locator(`${Selector.MODAL_OVERLAY}`)).toBeVisible();

		const candidates = page.locator(Selector.CONTENT_BOX).filter({ hasText: "Available Elements" }).last();
		await expect(candidates).toBeVisible();
		const links = page.locator(Selector.CONTENT_BOX).filter({ hasText: "Selected Elements" }).last();
		await expect(links).toBeVisible();

		const candidateRow1 = candidates.getByRole("row").filter({ hasText: "Machtlfinger" });
		await expect(candidateRow1).toBeVisible();
		await expect(candidateRow1.locator("button")).toBeEnabled();
		const candidateRow2 = candidates.getByRole("row").filter({ hasText: "Hacker Way" });
		await expect(candidateRow2).toBeVisible();
		await expect(candidateRow2.locator("button")).toBeDisabled();

		const linkRow1 = links.getByRole("row").filter({ hasText: "Hacker Way" });
		await expect(linkRow1).toBeVisible();
		await linkRow1.locator("button").click();
		await expect(candidateRow2.locator("button")).toBeEnabled();

		await candidateRow1.locator("button").click();
		await expect(links.getByRole("row").filter({ hasText: "Machtlfinger" })).toBeVisible();

		await page.getByRole("button", { name: "OK" }).click();

		await expect(page.getByText("Machtlfinger")).toHaveCount(1);
	});

	test("Document graph merges documents correctly", async ({ page }) => {
		await expect(page.getByText("Business Partner CDM Overview")).toBeVisible();
		await page.getByText("Mark Zuckerberg").click();
		await expect(page.getByText("Natural Person CDM")).toBeVisible();

		// Wait for the autocomplete input to be visible and clear it
		const screen = page.locator("div[data-role='screen']");
		const autocompleteInput = page.locator("div[data-role='autocomplete'] input");
		const attachedPortal = page.locator("div[data-role='attached-portal']");

		await expect(autocompleteInput).toBeVisible();
		await expect(autocompleteInput).toHaveValue("Hacker Way");

		await autocompleteInput.clear();
		await autocompleteInput.fill("Markt");

		await expect(attachedPortal).toBeVisible();
		await expect(attachedPortal.getByText("Markt")).toBeVisible();
		await attachedPortal.getByRole("option", { name: "Markt" }).click();

		await autocompleteInput.blur();
		await expect(autocompleteInput).toHaveValue("Markt");

		await autocompleteInput.clear();
		await autocompleteInput.fill("Hacker Way");

		await expect(attachedPortal.getByText("Hacker Way")).toBeVisible();
		await attachedPortal.getByRole("option", { name: "Hacker Way" }).click();
		await autocompleteInput.blur();

		await expect(screen.locator("div[data-role='messagebox']")).not.toBeVisible();
	});
});
