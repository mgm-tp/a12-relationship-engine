// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, type Locator } from "@playwright/test";

import { Selector, Showcase } from "../../../support/utils.js";

interface RowLook {
	readonly background: string;
	readonly color: string;
}

/**
 * The look of a row as painted: the text color of its first text and the first opaque background behind it. The
 * legacy Table paints its background on the row, the DataTable on its cells, so the background is searched upwards.
 */
async function lookOf(row: Locator): Promise<RowLook> {
	return row.evaluate((rowElement) => {
		const walker = document.createTreeWalker(rowElement, NodeFilter.SHOW_TEXT, {
			acceptNode: (node) =>
				/[A-Za-z]{3}/.test(node.textContent ?? "") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP
		});
		const text = walker.nextNode()?.parentElement ?? rowElement;
		let background = "rgba(0, 0, 0, 0)";

		for (
			let element: Element | null = text;
			element && background === "rgba(0, 0, 0, 0)";
			element = element.parentElement
		) {
			background = getComputedStyle(element).backgroundColor;
		}

		return { background, color: getComputedStyle(text).color };
	});
}

/** Whether a CSS color is a neutral grey, not a tint such as the blue of a selected or "info" row. */
function isNeutral(color: string): boolean {
	const channels = color.match(/\d+/g)?.slice(0, 3).map(Number) ?? [];

	return channels.length === 3 && Math.max(...channels) - Math.min(...channels) <= 8;
}

const restoreButton = (row: Locator) => row.locator("button").filter({ hasText: "add_circle" });
const removeButton = (row: Locator) => row.locator("button").filter({ hasText: "remove_circle" });

test.describe("Removed row appearance - Selected Items pane (non-CDM)", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto(Showcase.BUNDLE_BINDINGS);
	});

	// A removed row must read as greyed out, not as highlighted or selected, and its Restore must stay usable. On the
	// DataTable it once kept the selected row's blue and its dark text, as a disabled row would block Restore.
	test("a removed row is greyed out, text included, also while focus is on Restore", async ({ page }) => {
		await page.getByText("Akaco Bundle").click();
		await page.getByLabel("Product (List)").click();
		await page.getByRole("button", { name: "Edit" }).click();
		await expect(page.getByRole("heading", { name: "Edit relationship links" })).toBeVisible();

		const pane = page
			.locator(`${Selector.MODAL_OVERLAY} ${Selector.CONTENT_BOX}`)
			.filter({ hasText: "Selected Items" })
			.last();
		const linkedRows = pane.getByRole("row").filter({ has: removeButton(page.locator("*")) });
		await expect(linkedRows.nth(1)).toBeVisible();

		const removedName = (
			await linkedRows.first().getByRole("cell").or(linkedRows.first().getByRole("gridcell")).allInnerTexts()
		).find((text) => /[A-Za-z]{3}/.test(text));
		const keptName = (
			await linkedRows.nth(1).getByRole("cell").or(linkedRows.nth(1).getByRole("gridcell")).allInnerTexts()
		).find((text) => /[A-Za-z]{3}/.test(text));
		expect(removedName).toBeDefined();
		expect(keptName).toBeDefined();

		const removedRow = pane.getByRole("row").filter({ hasText: removedName!.trim() });
		const keptRow = pane.getByRole("row").filter({ hasText: keptName!.trim() });
		await page.mouse.move(0, 0);
		const linkedLook = await lookOf(removedRow);

		await removeButton(removedRow).click();
		await expect(restoreButton(removedRow)).toBeVisible();

		// Focus is still inside the row, on Restore: the greyed look must hold.
		await expect(restoreButton(removedRow)).toBeFocused();
		const focusedLook = await lookOf(removedRow);
		await restoreButton(removedRow).blur();
		const removedLook = await lookOf(removedRow);
		const keptLook = await lookOf(keptRow);

		expect(removedLook.color, "the removed row's text is greyed").not.toBe(keptLook.color);
		expect(removedLook.background, "the removed row's background is greyed").not.toBe(keptLook.background);
		expect(
			isNeutral(removedLook.background),
			`the removed row's background ${removedLook.background} is grey, not tinted`
		).toBe(true);
		expect(focusedLook, "the removed row stays greyed while focus is on Restore").toStrictEqual(removedLook);
		await expect(restoreButton(removedRow), "Restore stays usable").toBeEnabled();

		await restoreButton(removedRow).click();
		await expect(removeButton(removedRow)).toBeVisible();
		await page.mouse.move(0, 0);
		await expect.poll(() => lookOf(removedRow), "a restored row looks as before").toStrictEqual(linkedLook);

		await page.getByRole("button", { name: "Cancel" }).click();
		await expect(page.getByRole("heading", { name: "Edit relationship links" })).not.toBeVisible();
	});
});
