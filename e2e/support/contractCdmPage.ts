// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expect, type Page } from "@playwright/test";

import { isNetworkQuiet, startTrackingNetwork, uniqueValue } from "./utils.js";

const CONTRACT_CDM = "#section:Relationships,model:ContractCDM,module:ContractCDM";

export const SINCE = "05/08/2024";

export { uniqueValue };

export async function openOverview(page: Page) {
	await page.goto(CONTRACT_CDM);
	await page.reload();
	await expect(page.getByRole("heading", { name: "ContractCDM Overview" })).toBeVisible();
}

export async function openContract(page: Page, type: string) {
	const rows = await searchOverview(page, type);
	await rows.getByText(type, { exact: true }).click();
	await expect(typeField(page)).toHaveValue(type);
}

export function contractForm(page: Page) {
	return page.getByRole("form", { name: "Simple CDM Prototype" });
}

export function typeField(page: Page) {
	return contractForm(page).getByRole("textbox", { name: "Type" });
}

export async function saveContract(page: Page) {
	startTrackingNetwork(page);
	await contractForm(page).getByRole("button", { name: "Save" }).click();
	await waitUntilSaved(page);
}

export async function waitUntilSaved(page: Page) {
	const network = startTrackingNetwork(page);
	await expect.poll(() => isNetworkQuiet(network), { timeout: 15_000 }).toBe(true);
	await expectNoSaveError(page);
}

export async function expectNoSaveError(page: Page) {
	await expect(page.locator("#a12-validation-bar.validation-bar--error")).toHaveCount(0);
}

export function overviewRows(page: Page, text: string) {
	return page.getByRole("row").filter({ hasText: text });
}

export function coInsuredRows(page: Page, name: string) {
	return page
		.getByRole("table")
		.filter({ has: page.getByRole("columnheader", { name: "Co-insured since" }) })
		.getByRole("row")
		.filter({ hasText: name });
}

export function claimRows(page: Page, description: string) {
	return contractForm(page)
		.getByRole("table")
		.filter({ has: page.getByRole("columnheader", { name: "description" }) })
		.getByRole("row")
		.filter({ hasText: description });
}

export async function addCoInsurer(page: Page, name: string, since: string) {
	await openCoInsurerModal(page);
	const dialog = page.getByRole("dialog");
	await dialog.getByRole("table").first().getByRole("row").filter({ hasText: name }).getByRole("button").click();
	await page.getByRole("textbox", { name: "Co-insured since" }).fill(since);
	await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();

	await expect(dialog.getByRole("table").nth(1).getByRole("row").filter({ hasText: name })).toBeVisible();
	await closeCoInsurerModal(page);
}

export async function removeCoInsurer(page: Page, name: string) {
	await openCoInsurerModal(page);
	const selected = page.getByRole("dialog").getByRole("table").nth(1);
	await selected.getByRole("row").filter({ hasText: name }).getByRole("button").first().click();
	await closeCoInsurerModal(page);
}

export async function fillLiability(page: Page, value: string) {
	await page.getByRole("dialog").getByRole("textbox", { name: "Liability", exact: true }).fill(value);
}

export function liabilityTierValue(page: Page) {
	return page.getByRole("dialog").getByRole("textbox", { name: "Liability Tier" });
}

/**
 * Reopens the "Edit relationship" dialog on an already-selected co-insurer row and edits its
 * own-document fields. The row's "Edit additional properties" action (second button, after
 * "Remove") is the selected-row edit affordance confirmed from
 * `CoInsurerLinks-overview-edit.json`'s `rowActionGroup` and the `event_edit_link_document`
 * middleware, which reopens the same link-form dialog `addCoInsurer` fills.
 */
export async function editCoInsurerOwnFields(page: Page, name: string, fields: { since?: string; liability?: string }) {
	await openCoInsurerModal(page);
	const dialog = page.getByRole("dialog");
	const selected = dialog.getByRole("table").nth(1);
	await selected.getByRole("row").filter({ hasText: name }).getByRole("button").last().click();

	if (fields.since) {
		await dialog.getByRole("textbox", { name: "Co-insured since" }).fill(fields.since);
	}

	if (fields.liability) {
		await fillLiability(page, fields.liability);
	}

	await dialog.getByRole("button", { name: "Save" }).click();
	await closeCoInsurerModal(page);
}

export async function addClaim(page: Page, description: string) {
	await contractForm(page).getByRole("button", { name: "New" }).click();
	await page.getByRole("textbox", { name: "description" }).fill(description);
	await page.getByRole("button", { name: "Commit" }).click();
	await expect(typeField(page)).toBeVisible();
}

export async function createLegalEntityCoInsurer(page: Page, name: string) {
	await contractForm(page).getByRole("button", { name: "Add CoInsurer" }).click();
	await expect(page.getByText("Please select variant")).toBeVisible();
	await page.getByText("Legal Entity").click();
	const legalEntityForm = page.getByRole("form", { name: "Legal Entity CDM" });
	await expect(legalEntityForm).toBeVisible();
	await page.locator(`input[id^='a12-id']`).fill(name);
	await page.locator(`input[id^='a12-name']`).fill(name);
	await page.locator(`input[id^='a12-register']`).fill("1234567");
	await legalEntityForm.getByRole("button", { name: "Save" }).click();
	await expect(legalEntityForm).not.toBeVisible();
}

/**
 * Opens the linked document's own child activity by clicking a co-insured row (not the
 * "Edit additional properties" link-form dialog) and renames it through its own Save.
 */
export async function editCoInsurerDocumentName(page: Page, currentName: string, newName: string) {
	await coInsuredRows(page, currentName).click();
	const legalEntityForm = page.getByRole("form", { name: "Legal Entity CDM" });
	await expect(legalEntityForm).toBeVisible();
	await page.locator(`input[id^='a12-name']`).fill(newName);
	await legalEntityForm.getByRole("button", { name: "Save" }).click();
	await expect(typeField(page)).toBeVisible();
}

export async function fillNewLinkForm(page: Page, since: string) {
	const dialog = page.getByRole("dialog").filter({ has: page.getByRole("form", { name: "Edit relationship" }) });
	await expect(dialog).toBeVisible();
	await dialog.getByRole("textbox", { name: "Co-insured since" }).fill(since);
	await dialog.getByRole("button", { name: "Save" }).click();
	await expect(dialog).not.toBeVisible();
}

async function openCoInsurerModal(page: Page) {
	await contractForm(page).getByRole("button", { name: "Edit CoInsurer" }).click();
	await expect(page.getByRole("heading", { name: "Edit relationship" })).toBeVisible();
}

async function closeCoInsurerModal(page: Page) {
	await page.getByRole("button", { name: "OK" }).click();
	await expect(page.getByRole("heading", { name: "Edit relationship" })).not.toBeVisible();
}

export async function createContract(page: Page, coInsurer?: { name: string; since: string }): Promise<string> {
	const type = uniqueValue("contract");
	await openOverview(page);
	await page.getByRole("button", { name: "Add" }).first().click();
	await typeField(page).fill(type);

	if (coInsurer) {
		await addCoInsurer(page, coInsurer.name, coInsurer.since);
	}

	await saveContract(page);

	return type;
}

export async function saveAgainThenEdit(page: Page, type: string): Promise<string> {
	await saveContract(page);
	const updatedType = `${type}-updated`;
	await typeField(page).fill(updatedType);
	await saveContract(page);

	return updatedType;
}

export async function searchOverview(page: Page, text: string) {
	await openOverview(page);
	await page.getByPlaceholder("Search").fill(text);
	await page.getByPlaceholder("Search").press("Enter");

	return overviewRows(page, text);
}
