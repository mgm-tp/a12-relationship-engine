// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expectSaga } from "redux-saga-test-plan";
import { vi, test, expect, describe, afterEach } from "vitest";

import { Query } from "@com.mgmtp.a12.dataservices/dataservices-access";
import { QueryBuilder } from "@com.mgmtp.a12.querymodel/querymodel-core";
import type { QueryModel } from "@com.mgmtp.a12.querymodel/querymodel-core";

import { type RequestSelectorMapNG, DefaultRequestSelectorMapNG } from "../../requestSelectorMap.js";

import { DropdownSelectionHandler } from "./DropdownSelectionHandler.js";
import { ACTIVITY_ID, makeDataHolder, makeQueryModel, mockSelectors } from "./dropdownVariables.test-helpers.js";

const CREATED_AT_DESC = {
	field: "/__meta/createdAt",
	direction: Query.Direction.DESC,
	nullHandling: Query.NullHandling.NULLS_LAST,
	ignoreCase: true
};

describe("com.mgmtp.a12.relationshipengine-core.client.dataProvider.load.dropdownSort", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	test("falls back to createdAt when the query model declares no sort", async () => {
		const sort = await sortOfAvailableItemsRequest(makeQueryModel(undefined));

		expect(sort).toEqual([CREATED_AT_DESC]);
	});

	test("falls back when the query model declares an empty sort", async () => {
		const sort = await sortOfAvailableItemsRequest(withSort([]));

		expect(sort).toEqual([CREATED_AT_DESC]);
	});

	test("keeps the sort declared by the query model", async () => {
		const modelled = [{ field: "/Category/Name", direction: Query.Direction.ASC }];
		const sort = await sortOfAvailableItemsRequest(withSort(modelled));

		expect(sort).toEqual(modelled);
	});
});

function withSort(sort: Query.Order[]): QueryModel {
	const queryModel = makeQueryModel(QueryBuilder.exactMatch("/Category/Name", "x").build());

	return { ...queryModel, content: { ...queryModel.content, sort } };
}

/** Runs the available-items plan and reports the sort the handler passed to `queryCandidates`. */
async function sortOfAvailableItemsRequest(queryModel: QueryModel): Promise<Query.Order[] | undefined> {
	mockSelectors(queryModel, undefined);

	let requestedSort: Query.Order[] | undefined;
	const requestSelectorMap: RequestSelectorMapNG = {
		...DefaultRequestSelectorMapNG,
		queryCandidates: (config) => {
			requestedSort = config.sort;

			return DefaultRequestSelectorMapNG.queryCandidates(config);
		}
	};

	const handler = new DropdownSelectionHandler(requestSelectorMap);
	await expectSaga(handler.planForAvailableItems.bind(handler), ACTIVITY_ID, makeDataHolder({})).withState({}).run();

	return requestedSort;
}
