/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

import { test, expect, type Page } from "@playwright/test";

import { seed } from "../../../support/command.js";
import { Selector, Showcase } from "../../../support/utils.js";

const FIRST_NAME = "A12RE326";
const LAST_NAME_V1 = "ReeditV1";
const LAST_NAME_V2 = "ReeditV2";

function coInsuredTable(page: Page) {
	return page.getByRole("table").filter({ has: page.getByRole("columnheader", { name: "Co-insured since" }) });
}

function rowsForFirstName(page: Page) {
	return coInsuredTable(page).getByRole("row").filter({ hasText: FIRST_NAME });
}

function naturalPersonForm(page: Page) {
	return page.locator(Selector.CONTENT_BOX).filter({ hasText: "Natural Person CDM" }).last();
}

async function openMgmContract(page: Page) {
	await expect(page.getByText("ContractCDM Overview")).toBeVisible();
	await page.getByText("mgm technology partners GmbH").click();
	await expect(page.getByText("Simple CDM Prototype")).toBeVisible();
}

async function addDraftingChild(page: Page) {
	await page.getByRole("button", { name: "Add CoInsurer" }).click();
	await page.getByText("Natural Person").click();

	await expect(page.getByText("Natural Person CDM")).toBeVisible();
	await page.getByRole("textbox", { name: "First name" }).fill(FIRST_NAME);
	await page.getByRole("textbox", { name: "Last name" }).fill(LAST_NAME_V1);
	await page.getByRole("form", { name: "Natural Person CDM" }).getByRole("button", { name: "Save" }).click();

	await expect(page.getByRole("form", { name: "Natural Person CDM" })).not.toBeVisible({ timeout: 10000 });
	await expect(rowsForFirstName(page)).toHaveCount(1);
	await expect(rowsForFirstName(page)).toContainText(LAST_NAME_V1);
}

// The first parent Save opens the link-properties dialog instead of submitting, so Save must be re-issued.
async function persistParent(page: Page) {
	const outerSave = page.getByRole("form", { name: "Simple CDM Prototype" }).getByRole("button", { name: "Save" });
	const dialog = page.getByRole("dialog").filter({ has: page.getByRole("form", { name: "Edit relationship" }) });

	await outerSave.click();

	await expect(dialog).toBeVisible();
	await dialog.getByRole("textbox", { name: "Co-insured since" }).fill("01/01/2026");
	await dialog.getByRole("button", { name: "Save" }).click();
	await expect(dialog).not.toBeVisible();
	await expect(outerSave).toBeEnabled({ timeout: 15000 });
	await outerSave.click();
}

async function reopenAndReeditChild(page: Page) {
	await rowsForFirstName(page).click();
	await expect(page.getByRole("form", { name: "Natural Person CDM" })).toBeVisible({ timeout: 10000 });
	await expect(naturalPersonForm(page).getByRole("textbox", { name: "Last name" })).toHaveValue(LAST_NAME_V1);

	await naturalPersonForm(page).getByRole("textbox", { name: "Last name" }).fill(LAST_NAME_V2);
	await naturalPersonForm(page).getByRole("button", { name: "Save" }).click();

	await expect(page.getByRole("form", { name: "Natural Person CDM" })).not.toBeVisible({ timeout: 10000 });
}

test.describe("Contract CDM - re-edit a drafting CoInsurer before the parent is saved (A12RE-326 regression)", () => {
	test.beforeAll(seed);
	test.beforeEach(async ({ page }) => {
		await page.goto(Showcase.CONTRACT_CDM);
	});

	test("committing a re-edited drafting child twice, then saving, persists a single document with the latest edit", async ({
		page
	}) => {
		const pageErrors: string[] = [];
		page.on("pageerror", (error) => pageErrors.push(error.message));

		await openMgmContract(page);
		await addDraftingChild(page);

		await reopenAndReeditChild(page);

		await expect(rowsForFirstName(page)).toHaveCount(1);
		await expect(rowsForFirstName(page)).toContainText(LAST_NAME_V2);
		await expect(rowsForFirstName(page)).not.toContainText(LAST_NAME_V1);

		await persistParent(page);

		await expect(rowsForFirstName(page)).toHaveCount(1, { timeout: 15000 });
		await expect(rowsForFirstName(page)).toContainText(LAST_NAME_V2);
		expect(pageErrors).toEqual([]);

		// The route already points at the open contract form, so a reload reopens it without a fresh overview click.
		await page.reload();
		await expect(page.getByText("Simple CDM Prototype")).toBeVisible({ timeout: 15000 });
		await expect(rowsForFirstName(page)).toHaveCount(1, { timeout: 15000 });
		await expect(rowsForFirstName(page)).toContainText(LAST_NAME_V2);
		await expect(rowsForFirstName(page)).not.toContainText(LAST_NAME_V1);
		expect(pageErrors).toEqual([]);
	});
});
