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

import { test, expect, type ConsoleMessage, type Page } from "@playwright/test";

import { seed } from "../../../support/command.js";
import { Showcase } from "../../../support/utils.js";

// Seeded deterministically by services-utils/src/utils/data/cdmRequests.json.
const ADDRESS_AT_LIMIT = "Amphitheatre Pkwy";
const UPPER_LIMIT_REACHED_PATTERN = /upper limit reached/i;
const ALREADY_HAS_TWO_LINKS_PATTERN = /already has \[2\] links/;
const CRASH_SIGNATURE = "Not a valid Data EngineState Slice";
const CO_INSURED_SINCE = "01/01/2026";

interface Diagnostics {
	pageErrors: string[];
	consoleErrors: string[];
	flush: () => Promise<void>;
}

function collectDiagnostics(page: Page): Diagnostics {
	const pageErrors: string[] = [];
	const consoleErrors: string[] = [];
	const pending: Promise<void>[] = [];

	page.on("pageerror", (error) => pageErrors.push(error.message));
	page.on("console", (message) => {
		if (message.type() !== "error") {
			return;
		}

		pending.push(serializeConsoleError(message).then((line) => void consoleErrors.push(line)));
	});

	return { pageErrors, consoleErrors, flush: () => Promise.all(pending).then(() => undefined) };
}

async function serializeConsoleError(message: ConsoleMessage): Promise<string> {
	const serializedArgs = await Promise.all(
		message
			.args()
			.map((arg) =>
				arg
					.evaluate((value) => (value instanceof Error ? `${value.name}: ${value.message}` : String(value)))
					.catch(() => "<unserializable>")
			)
	);

	return [message.text(), ...serializedArgs].join(" | ");
}

// SAVING_FAILED_ERROR with empty content is the normal saving.failed({}) completion log; only the "Not a valid Data EngineState Slice" content is the crash.
async function assertNoCrash(diagnostics: Diagnostics) {
	await diagnostics.flush();
	expect(diagnostics.pageErrors).toEqual([]);
	expect(diagnostics.consoleErrors.some((line) => line.includes(CRASH_SIGNATURE))).toBe(false);
}

async function discardIfPrompted(page: Page) {
	const discardButton = page.getByRole("button", { name: /discard/i });

	if (await discardButton.isVisible().catch(() => false)) {
		await discardButton.click();
	}
}

async function openContract(page: Page) {
	await page.goto(Showcase.CONTRACT_CDM);
	await page.getByText("mgm technology partners GmbH").click();
	await expect(page.getByRole("form", { name: "Simple CDM Prototype" })).toBeVisible();
}

function validationBar(page: Page) {
	return page.locator("#a12-validation-bar");
}

async function assertValidationBarShowsConflict(page: Page) {
	const bar = validationBar(page);
	await expect(bar).toBeVisible();
	await expect(bar).toHaveClass(/validation-bar--error/);
	await expect(bar).toContainText(UPPER_LIMIT_REACHED_PATTERN);
	await expect(bar).toContainText(ALREADY_HAS_TWO_LINKS_PATTERN);
	await expect(page.locator('[data-role="text-output"]').filter({ hasText: UPPER_LIMIT_REACHED_PATTERN })).toHaveCount(
		0
	);
	await expect(page.locator('[data-role="toast-header"]')).toHaveCount(0);
}

function coInsuredTable(page: Page) {
	return page.getByRole("table").filter({ has: page.getByRole("columnheader", { name: "Co-insured since" }) });
}

// The table's rows populate asynchronously after the form mounts; the seed always leaves at least one
// co-insurer on this contract, so waiting for the first data row rules out reading the count too early.
async function coInsuredRowCount(page: Page): Promise<number> {
	const table = coInsuredTable(page);
	await expect(table.getByRole("row").nth(1)).toBeVisible({ timeout: 10000 });

	return (await table.getByRole("row").count()) - 1;
}

test.describe("CDM - Postal Address conflict is reported (A12RE-263 regression)", () => {
	test.beforeAll(seed);

	test("top-level CDM edit reports the conflict in the validation bar", async ({ page }) => {
		const diagnostics = collectDiagnostics(page);

		await page.goto(Showcase.BUSINESS_PARTNER_CDM);
		await expect(page.getByText("Business Partner CDM Overview")).toBeVisible();

		const ownerForm = page.getByRole("form", { name: "Natural Person CDM" });
		await page.getByText("Sundar Pichai").click();
		await expect(ownerForm).toBeVisible();
		await expect(page.locator(`[data-role='autocomplete'] input`)).toHaveValue(ADDRESS_AT_LIMIT);
		await ownerForm.getByRole("button", { name: "Cancel" }).click();
		await discardIfPrompted(page);
		await expect(page.getByText("Business Partner CDM Overview")).toBeVisible();

		const partnerForm = page.getByRole("form", { name: "Natural Person CDM" });
		await page.getByText("Mark Zuckerberg").click();
		await expect(partnerForm).toBeVisible();
		const dropdownInput = page.locator(`[data-role='autocomplete'] input`);
		const originalAddress = await dropdownInput.inputValue();
		expect(originalAddress).not.toBe(ADDRESS_AT_LIMIT);

		await dropdownInput.click();
		await page
			.locator(`[data-role='dropdown-item']`)
			.filter({ has: page.getByText(ADDRESS_AT_LIMIT) })
			.click();
		await expect(dropdownInput).toHaveValue(ADDRESS_AT_LIMIT);

		await partnerForm.getByRole("button", { name: "Save" }).click();

		await assertValidationBarShowsConflict(page);
		await assertNoCrash(diagnostics);

		await partnerForm.getByRole("button", { name: "Cancel" }).click();
		await discardIfPrompted(page);
		await expect(page.getByText("Business Partner CDM Overview")).toBeVisible();

		await page.getByText("Mark Zuckerberg").click();
		await expect(partnerForm).toBeVisible();
		await expect(dropdownInput).toHaveValue(originalAddress);
	});

	test("adding a Legal Entity co-insurer with a used Postal Address reports the conflict in the validation bar", async ({
		page
	}) => {
		const diagnostics = collectDiagnostics(page);

		await openContract(page);
		const initialCoInsuredCount = await coInsuredRowCount(page);

		await page.getByRole("button", { name: "Add CoInsurer" }).click();
		await expect(page.getByText("Please select variant")).toBeVisible();
		await page.getByText("Legal Entity").click();

		const legalEntityForm = page.getByRole("form", { name: "Legal Entity CDM" });
		await expect(legalEntityForm).toBeVisible();
		await page.locator(`input[id^='a12-id']`).fill(`a12re263-${Date.now()}`);
		await page.locator(`input[id^='a12-name']`).fill("Test Legal Entity A12RE-263");
		await page.locator(`input[id^='a12-register']`).fill("1234567");

		const dropdownInput = page.locator(`[data-role='autocomplete'] input`);
		await dropdownInput.click();
		await page
			.locator(`[data-role='dropdown-item']`)
			.filter({ has: page.getByText(ADDRESS_AT_LIMIT) })
			.click();
		await expect(dropdownInput).toHaveValue(ADDRESS_AT_LIMIT);

		await legalEntityForm.getByRole("button", { name: "Save" }).click();
		await expect(legalEntityForm).not.toBeVisible({ timeout: 10000 });
		expect(await coInsuredRowCount(page)).toBe(initialCoInsuredCount + 1);

		await page.getByRole("form", { name: "Simple CDM Prototype" }).getByRole("button", { name: "Save" }).click();

		// Composable-only: the parent's "Edit relationship" dialog collects the new link document's fields.
		const editRelationshipDialog = page
			.getByRole("dialog")
			.filter({ has: page.getByRole("form", { name: "Edit relationship" }) });
		await expect(editRelationshipDialog).toBeVisible();
		await expect(editRelationshipDialog.getByRole("heading", { name: "Additional Properties" })).toBeVisible();
		await editRelationshipDialog.getByRole("textbox", { name: "Co-insured since" }).fill(CO_INSURED_SINCE);
		await editRelationshipDialog.getByRole("button", { name: "Save" }).click();

		await assertValidationBarShowsConflict(page);
		// The bar entry names the table-bound Co-Insured element but offers no jump/focus action on either
		// route — this is Form Engine behavior, not a defect.
		await expect(validationBar(page)).toContainText("This issue cannot be fixed in the current form.");
		await assertNoCrash(diagnostics);

		await page.getByRole("form", { name: "Simple CDM Prototype" }).getByRole("button", { name: "Cancel" }).click();
		await discardIfPrompted(page);

		await openContract(page);
		expect(await coInsuredRowCount(page)).toBe(initialCoInsuredCount);
	});
});
