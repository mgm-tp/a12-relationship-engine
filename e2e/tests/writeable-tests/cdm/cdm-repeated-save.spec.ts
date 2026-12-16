// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect } from "@playwright/test";

import { seed } from "../../../support/command.js";
import {
	addClaim,
	addCoInsurer,
	claimRows,
	coInsuredRows,
	contractForm,
	createContract,
	createLegalEntityCoInsurer,
	fillNewLinkForm,
	openContract,
	openOverview,
	removeCoInsurer,
	saveAgainThenEdit,
	saveContract,
	searchOverview,
	SINCE,
	typeField,
	uniqueValue,
	waitUntilSaved
} from "../../../support/contractCdmPage.js";

const PARTNER = "Mark Zuckerberg";

test.describe("Contract CDM - repeated Save", () => {
	test.beforeAll(seed);

	test("a new contract is created once", async ({ page }) => {
		const type = uniqueValue("created");
		await openOverview(page);
		await page.getByRole("button", { name: "Add" }).first().click();
		await typeField(page).fill(type);
		await saveContract(page);
		await expect(typeField(page)).toHaveValue(type);
		const updatedType = await saveAgainThenEdit(page, type);

		await expect(await searchOverview(page, type)).toHaveCount(1);
		await openContract(page, updatedType);
	});

	test("a new contract with a co-insurer stores the link once", async ({ page }) => {
		const type = uniqueValue("with-co-insurer");
		await openOverview(page);
		await page.getByRole("button", { name: "Add" }).first().click();
		await typeField(page).fill(type);
		await addCoInsurer(page, PARTNER, SINCE);
		await saveContract(page);
		const updatedType = await saveAgainThenEdit(page, type);

		await expect(await searchOverview(page, type)).toHaveCount(1);
		await openContract(page, updatedType);
		await expect(coInsuredRows(page, PARTNER)).toHaveCount(1);
		await expect(coInsuredRows(page, PARTNER)).toContainText(SINCE);
	});

	test("a field edit on an existing contract is kept", async ({ page }) => {
		const type = await createContract(page);
		await openContract(page, type);
		await typeField(page).fill(`${type}-edited`);
		await saveContract(page);
		const updatedType = await saveAgainThenEdit(page, `${type}-edited`);

		await openContract(page, updatedType);
	});

	test("a co-insurer added to an existing contract is stored once", async ({ page }) => {
		const type = await createContract(page);
		await openContract(page, type);
		await addCoInsurer(page, PARTNER, SINCE);
		await saveContract(page);
		const updatedType = await saveAgainThenEdit(page, type);

		await openContract(page, updatedType);
		await expect(coInsuredRows(page, PARTNER)).toHaveCount(1);
		await expect(coInsuredRows(page, PARTNER)).toContainText(SINCE);
	});

	test("a co-insurer removed from an existing contract stays removed", async ({ page }) => {
		const type = await createContract(page, { name: PARTNER, since: SINCE });
		await openContract(page, type);
		await removeCoInsurer(page, PARTNER);
		await saveContract(page);
		const updatedType = await saveAgainThenEdit(page, type);

		await openContract(page, updatedType);
		await expect(coInsuredRows(page, PARTNER)).toHaveCount(0);
	});

	test("a claim created in an existing contract is stored once", async ({ page }) => {
		const description = uniqueValue("claim");
		const type = await createContract(page);
		await openContract(page, type);
		await addClaim(page, description);
		await saveContract(page);
		const updatedType = await saveAgainThenEdit(page, type);

		await openContract(page, updatedType);
		await expect(claimRows(page, description)).toHaveCount(1);
	});

	test("a co-insurer created in a sub activity is stored once", async ({ page }) => {
		const partner = uniqueValue("partner");
		const type = await createContract(page);
		await openContract(page, type);
		await createLegalEntityCoInsurer(page, partner);
		await contractForm(page).getByRole("button", { name: "Save" }).click();
		await fillNewLinkForm(page, SINCE);
		await waitUntilSaved(page);
		const updatedType = await saveAgainThenEdit(page, type);

		await openContract(page, updatedType);
		await expect(coInsuredRows(page, partner)).toHaveCount(1);
	});
});
