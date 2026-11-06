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

import { test, expect, describe } from "vitest";

import type { ModelMap } from "@com.mgmtp.a12.client/client-core";
import type { OverviewModel } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import type { QueryModel } from "@com.mgmtp.a12.querymodel/querymodel-core";

import { isExcludeMode } from "./base.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_NAME = "TestRelationship";
const OVERVIEW_MODEL_NAME = "SelectedItemsOverview";
const QUERY_MODEL_NAME = "SelectedItemsQuery";

function fakeOverviewModel(id: string, queryModelReference?: string): OverviewModel {
	return {
		header: {
			id,
			modelType: "overview",
			modelVersion: "1",
			modelReferences: queryModelReference
				? [{ modelType: "query", purpose: "query-model-for-overview", reference: queryModelReference }]
				: undefined
		},
		content: { configuration: { enableFilter: false }, columns: [], rowActionGroup: {} }
	};
}

function fakeQueryModel(id: string, exclude: boolean): QueryModel {
	return {
		header: { id, modelType: "query", modelVersion: "1" },
		content: {
			targetDocumentModel: "SomeDocumentModel",
			projectionName: "document",
			paging: { pageNumber: 0, pageSize: 20 },
			exclude
		}
	};
}

function stateWithSelectedItemsDataHolder(slices: object | undefined, models: ModelMap = {}): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				dataHolders: slices
					? [{ descriptor: { type: "selected", feature: "relationship", instanceId: "instance-1" }, slices }]
					: []
			}
		},
		models: {
			applicationModel: {},
			modelGraph: { documentModels: [], composeDocumentModels: [], relationshipModels: [] },
			models
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.model.base.isExcludeMode", () => {
	test("returns false when no matching SelectedItemsDataHolder exists", () => {
		expect(isExcludeMode(ACTIVITY_ID, RELATIONSHIP_NAME)(stateWithSelectedItemsDataHolder(undefined))).toBe(false);
	});

	test("returns false when the data holder has no selectedItemsOverviewModel configured", () => {
		const slices = { id: "id-1", uiConfiguration: { relationshipName: RELATIONSHIP_NAME, component: {} } };

		expect(isExcludeMode(ACTIVITY_ID, RELATIONSHIP_NAME)(stateWithSelectedItemsDataHolder(slices))).toBe(false);
	});

	test("returns false when the referenced overview model is not found", () => {
		const slices = {
			id: "id-1",
			uiConfiguration: {
				relationshipName: RELATIONSHIP_NAME,
				component: { selectedItemsOverviewModel: OVERVIEW_MODEL_NAME }
			}
		};

		expect(isExcludeMode(ACTIVITY_ID, RELATIONSHIP_NAME)(stateWithSelectedItemsDataHolder(slices, {}))).toBe(false);
	});

	test("returns false when the overview model has no query-model-for-overview reference", () => {
		const slices = {
			id: "id-1",
			uiConfiguration: {
				relationshipName: RELATIONSHIP_NAME,
				component: { selectedItemsOverviewModel: OVERVIEW_MODEL_NAME }
			}
		};
		const models = { [OVERVIEW_MODEL_NAME]: fakeOverviewModel(OVERVIEW_MODEL_NAME) };

		expect(isExcludeMode(ACTIVITY_ID, RELATIONSHIP_NAME)(stateWithSelectedItemsDataHolder(slices, models))).toBe(false);
	});

	test("returns true when the resolved query model carries exclude: true", () => {
		const slices = {
			id: "id-1",
			uiConfiguration: {
				relationshipName: RELATIONSHIP_NAME,
				component: { selectedItemsOverviewModel: OVERVIEW_MODEL_NAME }
			}
		};
		const models = {
			[OVERVIEW_MODEL_NAME]: fakeOverviewModel(OVERVIEW_MODEL_NAME, QUERY_MODEL_NAME),
			[QUERY_MODEL_NAME]: fakeQueryModel(QUERY_MODEL_NAME, true)
		};

		expect(isExcludeMode(ACTIVITY_ID, RELATIONSHIP_NAME)(stateWithSelectedItemsDataHolder(slices, models))).toBe(true);
	});

	test("returns false when the resolved query model does not carry exclude: true", () => {
		const slices = {
			id: "id-1",
			uiConfiguration: {
				relationshipName: RELATIONSHIP_NAME,
				component: { selectedItemsOverviewModel: OVERVIEW_MODEL_NAME }
			}
		};
		const models = {
			[OVERVIEW_MODEL_NAME]: fakeOverviewModel(OVERVIEW_MODEL_NAME, QUERY_MODEL_NAME),
			[QUERY_MODEL_NAME]: fakeQueryModel(QUERY_MODEL_NAME, false)
		};

		expect(isExcludeMode(ACTIVITY_ID, RELATIONSHIP_NAME)(stateWithSelectedItemsDataHolder(slices, models))).toBe(false);
	});
});
