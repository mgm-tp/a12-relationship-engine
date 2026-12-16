// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";

import { Selector, Showcase } from "../../support/utils.js";

test.describe.configure({ mode: "parallel" });

/** The only product AMR Corporation is linked to. */
const LINKED_PRODUCT = "Busahziz Jacket";

/** Title of the confirmation the CoInsurer RuM declares on its Cancel button. */
const CANCEL_CONFIRMATION = "Cancel CoInsurer Change";

test.describe("Dialog dismissal", () => {
	function clickOutside(page: Page) {
		return page.locator(Selector.MODAL_OVERLAY).click({ position: { x: 5, y: 5 } });
	}

	function cancelConfirmation(page: Page) {
		return page.getByRole("dialog").filter({ hasText: CANCEL_CONFIRMATION });
	}

	function editRelationshipHeading(page: Page) {
		return page.getByRole("heading", { name: "Edit relationship" });
	}

	async function openMgmContract(page: Page) {
		await page.goto(Showcase.CONTRACT_CDM);
		await page.getByText("mgm technology partners GmbH").click();
		await expect(page.getByText("Simple CDM Prototype")).toBeVisible();
	}

	async function openEditCoInsurerModal(page: Page) {
		await page.getByRole("button", { name: "Edit CoInsurer" }).click();
		await expect(editRelationshipHeading(page)).toBeVisible();
	}

	// The CoInsurer RuM declares a confirmation on Cancel. An outside click and Esc discard as well,
	// so both raise that confirmation instead of closing straight away.
	for (const { closing, dismiss } of [
		{ closing: "clicking outside", dismiss: clickOutside },
		{ closing: "pressing Esc", dismiss: (page: Page) => page.keyboard.press("Escape") }
	]) {
		test(`EditDualPaneDialog confirms the discard when ${closing} (CDM)`, async ({ page }) => {
			await openMgmContract(page);

			const coInsuredTable = page
				.getByRole("table")
				.filter({ has: page.getByRole("columnheader", { name: "Co-insured since" }) });
			await expect(coInsuredTable.getByText("Sundar Pichai")).toBeVisible();
			await expect(coInsuredTable.getByText("Amazon.com")).toBeVisible();

			await openEditCoInsurerModal(page);
			await dismiss(page);

			const confirmation = cancelConfirmation(page);
			await expect(confirmation).toBeVisible();

			await confirmation.getByRole("button", { name: "OK" }).click();
			await expect(editRelationshipHeading(page)).not.toBeVisible();

			await expect(coInsuredTable.getByText("Sundar Pichai")).toBeVisible();
			await expect(coInsuredTable.getByText("Amazon.com")).toBeVisible();
		});
	}

	test("EditDualPaneDialog keeps the links when the discard is aborted (CDM)", async ({ page }) => {
		await openMgmContract(page);
		await openEditCoInsurerModal(page);
		await clickOutside(page);

		const confirmation = cancelConfirmation(page);
		await confirmation.getByRole("button", { name: "Cancel" }).click();

		await expect(confirmation).not.toBeVisible();
		await expect(editRelationshipHeading(page)).toBeVisible();
	});

	test("VariantSelectionDialog closes when clicking outside", async ({ page }) => {
		await openMgmContract(page);

		await page.getByRole("button", { name: "Add CoInsurer" }).click();
		await expect(page.getByText("Please select variant")).toBeVisible();

		await clickOutside(page);
		await expect(page.getByText("Please select variant")).not.toBeVisible();
	});

	// No confirmation on Cancel here, so an outside click discards straight away. Asserting that the dialog
	// closes would prove nothing — committing closes it too.
	test("EditDualPaneDialog discards the change when clicking outside (non-CDM)", async ({ page }) => {
		await page.goto(Showcase.BRAND_BINDINGS);
		await expect(page.getByText("List of brands")).toBeVisible();
		await page.getByText("AMR Corporation").click();
		await expect(page.getByRole("heading", { name: "Brand", exact: true })).toBeVisible();

		await page.getByLabel("Product (List)").click();

		const linkRow = page.locator(Selector.TABLE_BODY_ROW).filter({ hasText: LINKED_PRODUCT });
		await expect(linkRow).toBeVisible();

		await page.getByRole("button", { name: "Edit" }).click();
		await expect(editRelationshipHeading(page)).toBeVisible();

		// `last()` skips the dialog box wrapping both panes.
		const selectedItems = page
			.locator(`${Selector.MODAL_OVERLAY} ${Selector.CONTENT_BOX}`)
			.filter({ hasText: "Selected Items" })
			.last();
		const linkInDialog = selectedItems.locator(Selector.TABLE_BODY_ROW).filter({ hasText: LINKED_PRODUCT });

		// Unlinking keeps the row and offers to restore it.
		await linkInDialog.getByRole("button", { name: "Remove" }).click();
		await expect(linkInDialog.getByRole("button", { name: "Restore" })).toBeVisible();

		await clickOutside(page);
		await expect(editRelationshipHeading(page)).not.toBeVisible();

		// A committed removal drops the row from the form; a discarded one leaves it linked.
		await expect(linkRow).toBeVisible();
	});
});
