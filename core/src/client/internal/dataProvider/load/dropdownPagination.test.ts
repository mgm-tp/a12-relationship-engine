// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { vi, test, expect, describe, afterEach } from "vitest";

import type { QueryJsonRpc2Response } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { QueryExecutionPlan } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import type { RelationshipEngineActions, RelationshipEngineDataHolder } from "../../../../store/index.js";

import { makeDataHolder, mockSelectors, productTypeQueryModel, runPlan } from "./dropdownVariables.test-helpers.js";

type DropdownDataHolder = RelationshipEngineDataHolder.DropdownSelectionDataHolder;
type DropdownData = RelationshipEngineDataHolder.DropdownSelectionDataHolder.Data;
type DropdownItem = RelationshipEngineDataHolder.DropdownSelectionDataHolder.DocumentItem;

describe("com.mgmtp.a12.relationshipengine-core.client.dataProvider.load.dropdownPagination", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	test("keeps the entries of the first page when the next one arrives", async () => {
		const loaded = makeItems(0, 10);
		const plan = await planFor({ pageNumber: 1 }, { availableItems: loaded });
		const data = applyResponse(plan, makeItems(10, 8), 18);

		expect(docRefsOf(data)).toEqual(docRefsOf({ availableItems: [...loaded, ...makeItems(10, 8)] }));
		expect(data.availableItemsFullCount).toBe(18);
	});

	test("replaces the entries on page 0, so a new search text starts over", async () => {
		const plan = await planFor({ pageNumber: 0 }, { availableItems: makeItems(0, 10) });
		const data = applyResponse(plan, makeItems(100, 3), 3);

		expect(docRefsOf(data)).toEqual(["doc-100", "doc-101", "doc-102"]);
	});

	test("skips entries that are already loaded", async () => {
		const plan = await planFor({ pageNumber: 1 }, { availableItems: makeItems(0, 10) });
		const data = applyResponse(plan, makeItems(8, 4), 12);

		expect(docRefsOf(data)).toHaveLength(12);
		expect(new Set(docRefsOf(data)).size).toBe(12);
	});

	test("keeps the loaded entries when a page past the last one comes back empty", async () => {
		const loaded = makeItems(0, 18);
		const plan = await planFor({ pageNumber: 2 }, { availableItems: loaded });
		const data = applyResponse(plan, [], 18);

		expect(docRefsOf(data)).toHaveLength(18);
	});
});

function makeItems(firstIndex: number, count: number): DropdownItem[] {
	return Array.from({ length: count }, function toItem(_unused, offset) {
		const docRef = `doc-${firstIndex + offset}`;

		return { docRef, document: {}, documentModelName: "Category_DM" };
	});
}

async function planFor(
	slices: Partial<DropdownDataHolder["slices"]>,
	data: Partial<DropdownData>
): Promise<QueryExecutionPlan | undefined> {
	const queryModel = productTypeQueryModel();
	mockSelectors(queryModel, { Product: { Type: "Footwear" } });

	const dataHolder: DropdownDataHolder = {
		...makeDataHolder(slices),
		data: { selectedItem: undefined, availableItems: [], availableItemsFullCount: 0, links: [], ...data }
	};

	return runPlan("planForAvailableItems", queryModel, dataHolder);
}

function applyResponse(plan: QueryExecutionPlan | undefined, entries: DropdownItem[], fullSize: number): DropdownData {
	const response = { result: { entries, links: [], fullSize } } as unknown as QueryJsonRpc2Response;
	const updates = plan?.applyResponse([response], {}).next().value as
		| RelationshipEngineActions.Commands.UpdatedDataHolder[]
		| undefined;

	return (updates?.[0] as unknown as { data: DropdownData }).data;
}

function docRefsOf(data: Pick<DropdownData, "availableItems">): string[] {
	return data.availableItems.map(function toDocRef(item: DropdownItem) {
		return item.docRef;
	});
}
