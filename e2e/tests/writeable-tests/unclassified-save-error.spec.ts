// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, type Page, type Route } from "@playwright/test";

import { seed } from "../../support/command.js";
import { Selector, Showcase } from "../../support/utils.js";

interface RpcRequestItem {
	readonly id?: string | number | null;
}

function parseRpcRequestItems(postData: unknown): readonly RpcRequestItem[] {
	const items = Array.isArray(postData) ? postData : [postData];

	return items.filter((item): item is RpcRequestItem => typeof item === "object" && item !== null);
}

async function fulfillWithUnrecognizedExceptionShape(route: Route) {
	const items = parseRpcRequestItems(route.request().postDataJSON());
	const body = items.map((item) => ({
		jsonrpc: "2.0",
		id: item.id ?? null,
		error: {
			code: -32000,
			message: "Unrecognized server failure",
			data: { level: "CRITICAL", reason: "no Exception shape" }
		}
	}));

	await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
}

async function fulfillWithNonJsonRpcBody(route: Route) {
	await route.fulfill({ status: 500, contentType: "text/plain", body: "Internal Server Error" });
}

function genericFallbackTitle(page: Page) {
	return page.getByText("Saving failed");
}

function genericFallbackDescription(page: Page) {
	return page.getByText("The data could not be saved because an unexpected error occurred.");
}

async function prepareSecondBrandLink(page: Page): Promise<void> {
	await page.getByText("Bel Shoes").click();
	await expect(page.getByText("Standalone Relationship Engine")).toBeVisible();

	const selectedItems = page.locator(Selector.CONTENT_BOX).filter({ hasText: "Selected Items" }).last();
	await expect(selectedItems.getByText("SouthTrust Corp.")).toBeVisible();

	const candidates = page.locator(Selector.CONTENT_BOX).filter({ hasText: "List all brands" }).last();
	const candidate = candidates.locator(Selector.TABLE_BODY_ROW).filter({ hasText: "VF Corporation" });
	await expect(candidate.getByRole("button")).not.toBeDisabled();
	await candidate.locator(Selector.BUTTON).click();

	await expect(page.getByText("Edit relationship")).toBeVisible();
	await page.getByLabel("Manufacturing Site").fill("test-site");
	await page.getByRole("button", { name: "OK" }).click();

	const link = selectedItems.locator(Selector.TABLE_BODY_ROW).filter({ hasText: "VF Corporation" });
	await expect(link).toBeVisible();
}

test.describe("Unclassified save error renders the generic fallback (A12RE-374)", () => {
	test.beforeAll(seed);
	test.beforeEach(async ({ page }) => {
		await page.goto(Showcase.STANDALONE_RELATIONSHIP);
		await expect(page.getByText("List of products")).toBeVisible();
	});

	test("a JSON-RPC error response without an Exception shape renders the generic fallback box", async ({ page }) => {
		await prepareSecondBrandLink(page);

		await page.route("**/api/v2/rpc", fulfillWithUnrecognizedExceptionShape, { times: 1 });
		await page.getByRole("button", { name: "Save" }).click();

		await expect(genericFallbackTitle(page)).toBeVisible();
		await expect(genericFallbackDescription(page)).toBeVisible();

		await page.getByRole("button", { name: "Cancel" }).click();
	});

	test("a response that is not a JSON-RPC array at all renders the generic fallback box", async ({ page }) => {
		await prepareSecondBrandLink(page);

		await page.route("**/api/v2/rpc", fulfillWithNonJsonRpcBody, { times: 1 });
		await page.getByRole("button", { name: "Save" }).click();

		await expect(genericFallbackTitle(page)).toBeVisible();
		await expect(genericFallbackDescription(page)).toBeVisible();

		await page.getByRole("button", { name: "Cancel" }).click();
	});
});
