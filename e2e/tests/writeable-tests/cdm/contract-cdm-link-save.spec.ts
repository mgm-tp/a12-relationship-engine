// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, type Page } from "@playwright/test";

import { seed } from "../../../support/command.js";
import {
	addCoInsurer,
	coInsuredRows,
	contractForm,
	createContract,
	createLegalEntityCoInsurer,
	editCoInsurerDocumentName,
	editCoInsurerOwnFields,
	fillNewLinkForm,
	openContract,
	removeCoInsurer,
	saveAgainThenEdit,
	saveContract,
	SINCE,
	uniqueValue,
	waitUntilSaved
} from "../../../support/contractCdmPage.js";

const PARTNER = "Mark Zuckerberg";
const HIGH_LIABILITY = "150000.00";
const HIGH_LIABILITY_DISPLAY = "150,000.00";

interface RpcErrorResponse {
	error: unknown;
}

function isRpcErrorResponse(value: unknown): value is RpcErrorResponse {
	return typeof value === "object" && value !== null && "error" in value;
}

function trackRpcErrors(page: Page): unknown[] {
	const rpcErrors: unknown[] = [];

	page.on("response", (response) => {
		if (!response.url().includes("/api/v2/rpc")) {
			return;
		}

		void response
			.json()
			.then((body: unknown) => {
				if (isRpcErrorResponse(body)) {
					rpcErrors.push(body.error);
				}
			})
			.catch(() => undefined);
	});

	return rpcErrors;
}

test.describe("Contract CDM - link own-document save", () => {
	test.beforeAll(seed);

	test("removing a co-insurer whose own-document carries a recomputed field saves cleanly (Defect A)", async ({
		page
	}) => {
		test.slow();
		const pageErrors: string[] = [];
		page.on("pageerror", (error) => pageErrors.push(error.message));
		const rpcErrors = trackRpcErrors(page);

		const type = await createContract(page, { name: PARTNER, since: SINCE });
		await openContract(page, type);
		await editCoInsurerOwnFields(page, PARTNER, { liability: HIGH_LIABILITY });
		await saveContract(page);

		// Reopen to run the full recompute pass over the already-persisted, already-correct liabilityTier.
		await openContract(page, type);
		await removeCoInsurer(page, PARTNER);
		await saveContract(page);
		const updatedType = await saveAgainThenEdit(page, type);

		await openContract(page, updatedType);
		await expect(coInsuredRows(page, PARTNER)).toHaveCount(0);
		expect(pageErrors).toEqual([]);
		expect(rpcErrors).toEqual([]);
	});

	test("adding a co-insurer and editing its own fields before the first parent save persists both (Defect B1)", async ({
		page
	}) => {
		test.slow();
		const pageErrors: string[] = [];
		page.on("pageerror", (error) => pageErrors.push(error.message));
		const rpcErrors = trackRpcErrors(page);

		const type = await createContract(page);
		await openContract(page, type);
		await addCoInsurer(page, PARTNER, SINCE);
		await editCoInsurerOwnFields(page, PARTNER, { liability: HIGH_LIABILITY });
		await saveContract(page);
		const updatedType = await saveAgainThenEdit(page, type);

		await openContract(page, updatedType);
		await expect(coInsuredRows(page, PARTNER)).toHaveCount(1);
		await expect(coInsuredRows(page, PARTNER)).toContainText(SINCE);
		await expect(coInsuredRows(page, PARTNER)).toContainText(HIGH_LIABILITY_DISPLAY);
		expect(pageErrors).toEqual([]);
		expect(rpcErrors).toEqual([]);
	});

	test("removing a co-insurer after renaming its own document in the child form saves cleanly", async ({ page }) => {
		test.slow();
		const pageErrors: string[] = [];
		page.on("pageerror", (error) => pageErrors.push(error.message));
		const consoleErrors: string[] = [];
		page.on("console", (msg) => {
			if (msg.type() === "error") {
				consoleErrors.push(msg.text());
			}
		});
		const rpcErrors = trackRpcErrors(page);

		const type = await createContract(page);
		await openContract(page, type);
		const entity = uniqueValue("coinsurer");
		await createLegalEntityCoInsurer(page, entity);
		await contractForm(page).getByRole("button", { name: "Save" }).click();
		await fillNewLinkForm(page, SINCE);
		await waitUntilSaved(page);
		await openContract(page, type);

		const renamed = `${entity}-edited`;
		await editCoInsurerDocumentName(page, entity, renamed);
		await removeCoInsurer(page, renamed);
		await saveContract(page);

		expect(consoleErrors).not.toContainEqual(expect.stringMatching(/Document not loaded or missing for docRef/));
		expect(pageErrors).toEqual([]);
		expect(rpcErrors).toEqual([]);
	});
});
