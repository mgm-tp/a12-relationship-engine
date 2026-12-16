// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect } from "@playwright/test";

import { seed } from "../../../support/command";
import { Selector, Showcase } from "../support/utils";

test.describe.configure({ mode: "parallel" });

test.describe("Customize sorting by componentProvider", () => {
	test.beforeAll(seed);
	test.beforeEach(async ({ page }) => {
		await page.goto(Showcase.CONTRACT_CUSTOM_SORTING);
		await expect(page.getByText("Contract Overview")).toBeVisible();
		await page.getByRole("row").getByText("german").click();
	});

	test("should work with DualPane", async ({ page }) => {
		await page.getByText("Co-Insured (Dual)").click();
		await expect(page.getByText("Customized DualPane - Selected items are sorted DESC")).toBeVisible();

		const dualPaneLinks = page.getByRole("form").getByRole("table").nth(1);
		await expect(dualPaneLinks.getByRole("row").nth(1).getByRole("cell").nth(1)).toHaveText("Sundar Pichai");
		await expect(dualPaneLinks.getByRole("row").nth(2).getByRole("cell").nth(1)).toHaveText("Amazon.com");
	});

	test("should work with TableList its edit component", async ({ page }) => {
		await page.getByText("Co-Insured (TableList)").click();
		await expect(page.getByText("Customized TableList - Selected items are sorted DESC")).toBeVisible();

		const tableList = page.getByRole("form").getByRole("table").last();
		await expect(tableList.getByRole("row").nth(1).getByRole("cell").nth(0)).toHaveText("Sundar Pichai");
		await expect(tableList.getByRole("row").nth(2).getByRole("cell").nth(0)).toHaveText("Amazon.com");

		await page.getByRole("button", { name: "Edit" }).click();
		await expect(page.getByText("Edit relationship")).toBeVisible();
		await expect(page.getByText("Customized DualPane - Selected items are sorted DESC")).toBeVisible();

		const modalOverlay = page.locator(`${Selector.MODAL_OVERLAY} ${Selector.CONTENT_BOX}`);

		const candidates = modalOverlay.filter({ has: page.getByText("Available Items") }).last();
		await expect(candidates).toBeVisible();

		const links = modalOverlay.filter({ has: page.getByText("Selected items") }).last();
		await expect(links).toBeVisible();
		await expect(links.getByRole("row").nth(1).getByRole("cell").nth(1)).toHaveText("Sundar Pichai");
		await expect(links.getByRole("row").nth(2).getByRole("cell").nth(1)).toHaveText("Amazon.com");
	});
});
