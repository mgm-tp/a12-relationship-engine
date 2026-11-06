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

import { expectSaga } from "redux-saga-test-plan";
import { vi } from "vitest";

import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import type { Query } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { DocumentModel, IGeneratedCodeAccessor } from "@com.mgmtp.a12.kernel/kernel-md-facade";
import type { QueryExecutionPlan } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import { QueryBuilder } from "@com.mgmtp.a12.querymodel/querymodel-core";
import type { QueryModel } from "@com.mgmtp.a12.querymodel/querymodel-core";

import { ModelSelectors, DocumentSelectors, RelationshipEngineDataHolder } from "../../../../store/index.js";
import {
	type RequestSelectorMapNG as RERequestSelectorMap,
	DefaultRequestSelectorMapNG as REDefaultRequestSelectorMap
} from "../../requestSelectorMap.js";

import { DropdownSelectionHandler } from "./DropdownSelectionHandler.js";

export const ACTIVITY_ID = "activity-1";

export function stubRequestSelectorMap(query: QueryModel.Content): RERequestSelectorMap {
	const request = { jsonrpc: "2.0" as const, method: "QUERY" as const, id: "q", params: { query } };

	return { ...REDefaultRequestSelectorMap, queryCandidates: () => () => request, queryLinks: () => () => request };
}

export function makeDataHolder(
	overrides: Partial<RelationshipEngineDataHolder.DropdownSelectionDataHolder.Slices>
): RelationshipEngineDataHolder.DropdownSelectionDataHolder {
	return {
		descriptor: RelationshipEngineDataHolder.DropdownSelectionDataHolder.createDescriptor("1"),
		dirty: false,
		loadingState: "loaded",
		savingState: "not_saved",
		slices: {
			id: "1",
			uiConfiguration: {
				relationshipName: "ProductCategory",
				targetRole: "category",
				component: { componentType: "DropDownSelection" }
			},
			availableItemsQueryModel: "AvailableItemsQM",
			selectedItemQueryModel: "SelectedItemQM",
			elementRef: "elementRef1",
			sourceEntity: { docRef: "prod-1", role: "source" },
			searchText: undefined,
			pageNumber: 0,
			isLoading: false,
			...overrides
		}
	};
}

export function queryOf(plan: QueryExecutionPlan | undefined): Query.QueryRoot {
	return (plan?.requests[0].params as { query: Query.QueryRoot }).query;
}

export function makeQueryModel(constraint: Query.Operator | undefined): QueryModel {
	return {
		content: {
			targetDocumentModel: "Category_DM",
			projectionName: "document",
			paging: { pageNumber: 0, pageSize: 20 },
			fields: ["/Category/Name"],
			constraint
		}
	} as QueryModel;
}

export function productTypeQueryModel(): QueryModel {
	return makeQueryModel(QueryBuilder.exactMatch("/Category/AcceptedType", "${Product_DM, [/Product/Type]}").build());
}

export function mockSelectors(queryModel: QueryModel, parentDocument: object | undefined): void {
	vi.spyOn(DocumentSelectors, "rootDocRef").mockReturnValue(() => undefined);
	vi.spyOn(DocumentSelectors, "document").mockReturnValue(() => parentDocument);
	vi.spyOn(ActivitySelectors, "activityPropById").mockReturnValue(() => undefined);
	vi.spyOn(ModelSelectors, "queryModel").mockReturnValue(() => ({
		queryModel,
		documentModel: {} as DocumentModel,
		validatorProvider: {} as IGeneratedCodeAccessor
	}));
	vi.spyOn(ModelSelectors, "sourceDocumentModelName").mockReturnValue(() => "Product_DM");
	vi.spyOn(ModelSelectors, "sourceDocumentModel").mockReturnValue(() => productDocumentModel());
	vi.spyOn(ModelSelectors, "resolveFieldPathByElementRef").mockReturnValue("/Category/Name");
}

export async function runPlan(
	planMethod: "planForAvailableItems" | "planForSelectedItem",
	queryModel: QueryModel,
	dataHolder: RelationshipEngineDataHolder.DropdownSelectionDataHolder
): Promise<QueryExecutionPlan | undefined> {
	const handler = new DropdownSelectionHandler(stubRequestSelectorMap(queryModel.content));
	const { returnValue } = await expectSaga(handler[planMethod].bind(handler), ACTIVITY_ID, dataHolder)
		.withState({})
		.run();

	return returnValue;
}

function productDocumentModel(): DocumentModel {
	return {
		header: { id: "Product_DM", modelType: "document", modelVersion: "1" },
		content: {
			modelInfo: {},
			modelConfig: { timeZone: "UTC" },
			documentUniquenessCriteria: [],
			modelRoot: group("RootGroup", 1, [
				group("Product", 1, [
					field("Type", "StringType"),
					field("Note", "StringType"),
					field("Tags", "StringType"),
					field("Size", "NumberType"),
					dateField("Released"),
					field("Discontinued", "BooleanType"),
					group("Vendor", 1, [field("Name", "StringType")]),
					group("Variants", 5, [field("Color", "StringType")])
				]),
				group("__meta", 1, [field("docRef", "StringType")])
			])
		}
	};
}

type ScalarFieldType =
	| DocumentModel.BooleanType["type"]
	| DocumentModel.StringType["type"]
	| DocumentModel.NumberType["type"];

function field(name: string, fieldType: ScalarFieldType): DocumentModel.Field {
	return { type: "Field", id: name, name, fieldType: { type: fieldType } as DocumentModel.FieldType };
}

function dateField(name: string): DocumentModel.Field {
	return {
		type: "Field",
		id: name,
		name,
		fieldType: { type: "DateType", format: "yyyy-MM-dd", datePrecision: "FULL" }
	};
}

function group(name: string, repeatability: number, elements: readonly DocumentModel.Element[]): DocumentModel.Group {
	return { type: "Group", id: name, name, repeatability, elements };
}
