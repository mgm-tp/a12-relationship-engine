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

import type { Activity } from "@com.mgmtp.a12.client/client-core";

import { RelationshipEngineDataHolder } from "../../dataHolder.js";

import { queryVariableKeysOf } from "./queryVariableKeysOf.js";

const QUERY_MODEL_NAME = "Candidates-query";
const OVERVIEW_MODEL_NAME = "Candidates-overview";

function queryModelWithPlaceholder(value: string): object {
	return {
		header: { id: QUERY_MODEL_NAME, modelType: "query", modelVersion: "1" },
		content: {
			targetDocumentModel: "Category_DM",
			projectionName: "document",
			paging: { pageNumber: 0, pageSize: 20 },
			constraint: { operator: "exact_match", field: "/Properties/accepted", value }
		}
	};
}

function overviewModel(): object {
	return {
		header: {
			id: OVERVIEW_MODEL_NAME,
			modelType: "overview",
			modelVersion: "1",
			modelReferences: [{ purpose: "query-model-for-overview", modelType: "query", reference: QUERY_MODEL_NAME }]
		},
		content: { columns: [] }
	};
}

function dropdownHolder(): Activity.DataHolder {
	return {
		descriptor: RelationshipEngineDataHolder.DropdownSelectionDataHolder.createDescriptor("d1"),
		slices: {
			id: "instance-1",
			uiConfiguration: { relationshipName: "ProductCategory", targetRole: "Category" },
			sourceEntity: { docRef: "root-1", role: "Product" },
			availableItemsQueryModel: QUERY_MODEL_NAME
		},
		dirty: false,
		loadingState: "loaded",
		savingState: "not_saved"
	};
}

function paneHolder(): Activity.DataHolder {
	return {
		descriptor: { type: "selected", feature: "relationship", instanceId: "i1" },
		slices: {
			id: "instance-2",
			uiConfiguration: {
				relationshipName: "ProductCategory",
				targetRole: "Category",
				component: { selectedItemsOverviewModel: OVERVIEW_MODEL_NAME }
			},
			sourceEntity: { docRef: "root-1", role: "Product" }
		},
		dirty: false,
		loadingState: "loaded",
		savingState: "not_saved"
	};
}

function stateWith(models: object): object {
	return { models: { applicationModel: {}, modelGraph: {}, models } };
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.queryVariable.queryVariableKeysOf", () => {
	test("reports the variable key a dropdown holder's query references", () => {
		const models = { [QUERY_MODEL_NAME]: queryModelWithPlaceholder("${Product_DM, [/Properties/type]}") };

		expect(queryVariableKeysOf(dropdownHolder())(stateWith(models))).toEqual(["Product_DM/Properties/type"]);
	});

	test("reports nothing when the query holds a literal value", () => {
		const models = { [QUERY_MODEL_NAME]: queryModelWithPlaceholder("footwear") };

		expect(queryVariableKeysOf(dropdownHolder())(stateWith(models))).toEqual([]);
	});

	test("reports nothing while the models are not loaded", () => {
		expect(queryVariableKeysOf(dropdownHolder())(stateWith({}))).toEqual([]);
	});

	test("resolves a pane holder through the overview model's query model reference", () => {
		const models = {
			[OVERVIEW_MODEL_NAME]: overviewModel(),
			[QUERY_MODEL_NAME]: queryModelWithPlaceholder("${Product_DM, [/Properties/type]}")
		};

		expect(queryVariableKeysOf(paneHolder())(stateWith(models))).toEqual(["Product_DM/Properties/type"]);
	});

	test("returns the same reference for an unchanged state", () => {
		const models = { [QUERY_MODEL_NAME]: queryModelWithPlaceholder("${Product_DM, [/Properties/type]}") };
		const state = stateWith(models);
		const holder = dropdownHolder();

		expect(queryVariableKeysOf(holder)(state)).toBe(queryVariableKeysOf(holder)(state));
	});
});
