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

import { seed } from "../../support/command.js";
import { Showcase } from "../../support/utils.js";

const CO_INSURED_SINCE = "05/08/2024";

test.describe("Contract CDM - Save after adding a CoInsurer link (A12RE-318 regression)", () => {
	test.beforeAll(seed);
	test.beforeEach(async ({ page }) => {
		await page.goto(Showcase.CONTRACT_CDM);
	});

	function coInsuredTable(page: Page) {
		return page.getByRole("table").filter({ has: page.getByRole("columnheader", { name: "Co-insured since" }) });
	}

	function selectedTableInModal(page: Page) {
		return page.getByRole("dialog").getByRole("table", { name: /Selected items/ });
	}

	async function openMgmContract(page: Page) {
		await page.getByText("mgm technology partners GmbH").click();
		await expect(page.getByText("Simple CDM Prototype")).toBeVisible();
	}

	async function openEditCoInsurerModal(page: Page) {
		await page.getByRole("button", { name: "Edit CoInsurer" }).click();
		await expect(page.getByRole("heading", { name: "Edit relationship" })).toBeVisible();
	}

	async function addMarkZuckerbergWithSinceDate(page: Page) {
		const candidatesTable = page.getByRole("table", { name: /Available Items/ });
		const candidateRow = candidatesTable.getByRole("row").filter({ hasText: "Mark Zuckerberg" });
		await expect(candidateRow).toBeVisible();
		await candidateRow.getByRole("button").click();

		await expect(page.getByRole("dialog")).toBeVisible();
		const since = page.getByRole("textbox", { name: "Co-insured since" });
		await expect(since).toBeVisible();
		await since.fill(CO_INSURED_SINCE);
		await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();

		await expect(selectedTableInModal(page).getByRole("row").filter({ hasText: "Mark Zuckerberg" })).toBeVisible();
		await page.getByRole("button", { name: "OK" }).click();
		await expect(page.getByRole("heading", { name: "Edit relationship" })).not.toBeVisible();
	}

	test("outer Save after adding a co-insurer link does not crash and persists the link across a reload", async ({
		page
	}) => {
		const pageErrors: string[] = [];
		page.on("pageerror", (error) => pageErrors.push(error.message));

		await openMgmContract(page);
		await openEditCoInsurerModal(page);
		await addMarkZuckerbergWithSinceDate(page);

		// The outer main form's Save — NOT dialog/child-form-scoped — is what triggers the reload
		// that used to crash CDM (dgDoc is undefined) and revert nonCDM to a stale value (A12RE-318).
		await page.getByRole("form", { name: "Simple CDM Prototype" }).getByRole("button", { name: "Save" }).click();

		await expect(coInsuredTable(page).getByText("Mark Zuckerberg")).toBeVisible();
		await expect(coInsuredTable(page).getByText(CO_INSURED_SINCE)).toBeVisible();
		expect(pageErrors).toEqual([]);

		// Proves the wrong-reload/UI-revert half of the defect is fixed, not just the crash.
		await page.reload();
		await expect(coInsuredTable(page).getByText("Mark Zuckerberg")).toBeVisible();
		await expect(coInsuredTable(page).getByText(CO_INSURED_SINCE)).toBeVisible();
		expect(pageErrors).toEqual([]);
	});
});
