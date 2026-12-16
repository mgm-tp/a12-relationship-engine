// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect } from "@playwright/test";

import { PWUtils, Selector, Showcase } from "../../support/utils.js";

test.describe.configure({ mode: "parallel" });

const DROPDOWN_HINT = "[data-role='dropdown-hint']";

test.describe("Stale autocomplete clearance", () => {
	test.describe("Product Bindings - 'is manufactured by' dropdown", () => {
		test.beforeEach(async ({ page }) => {
			await page.goto(Showcase.PRODUCT_BINDINGS);
			await expect(page.getByText("List of products")).toBeVisible();
			await page.getByText("Bakezdi Shirt").click();
			await expect(page.getByText("Product", { exact: true })).toBeVisible();
		});

		test("clears stale dropdown items when text drops below min-search threshold (non-CDM)", async ({ page }) => {
			const searchInput = page.locator(Selector.AUTOCOMPLETE_INPUT);
			await searchInput.click();
			await searchInput.fill("Cin");

			await expect(page.locator(Selector.DROPDOWN_ITEM).first()).toBeVisible();

			await searchInput.fill("Ci");

			await expect(page.locator(Selector.DROPDOWN_ITEM)).toHaveCount(0);
			await expect(page.locator(DROPDOWN_HINT)).toBeVisible();
			await expect(page.locator(DROPDOWN_HINT)).toHaveText("Enter at least 3 characters");
		});

		test("hides Load More footer when text drops below min-search threshold", async ({ page }) => {
			const searchInput = page.locator(Selector.AUTOCOMPLETE_INPUT);
			await searchInput.click();
			await searchInput.fill("Cin");

			await expect(page.locator(Selector.DROPDOWN_ITEM).first()).toBeVisible();

			await searchInput.fill("Ci");

			await expect(page.getByText("Load More")).not.toBeVisible();
			await expect(page.locator(DROPDOWN_HINT)).toBeVisible();
		});
	});

	test.describe("Contract CDM - Policy Holder dropdown", () => {
		test.beforeEach(async ({ page }) => {
			await page.goto(Showcase.CONTRACT_CDM);
			await expect(page.getByText("ContractCDM Overview")).toBeVisible();
			await page.getByText("mgm technology partners GmbH").first().click();
			await expect(page.getByText("Simple CDM Prototype")).toBeVisible();
			await page.locator(Selector.CONTENT_BOX_HEADER).getByRole("link", { name: "Policy Holder" }).click();
		});

		test("clears stale dropdown items when text drops below min-search threshold (CDM)", async ({ page }) => {
			const textLinePolicyHolder = PWUtils.selectTextFieldByLabel(page, "Policy Holder");
			await expect(textLinePolicyHolder).toBeVisible();

			const searchInput = textLinePolicyHolder.locator("input");
			await searchInput.click();
			await searchInput.fill("Ama");

			await expect(page.locator(Selector.DROPDOWN_ITEM).first()).toBeVisible();

			await searchInput.fill("Am");

			await expect(page.locator(Selector.DROPDOWN_ITEM)).toHaveCount(0);
			await expect(page.locator(DROPDOWN_HINT)).toBeVisible();
		});
	});
});
