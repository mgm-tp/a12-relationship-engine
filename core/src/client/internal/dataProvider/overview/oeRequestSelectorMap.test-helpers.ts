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

import { vi } from "vitest";

import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import type { Activity } from "@com.mgmtp.a12.client/client-core";
import type { Query, QueryJsonRpc2Request } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";
import type {
	OverviewModel,
	RequestSelectorMap as OERequestSelectorMap
} from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import type { RelationshipEngineDataHolder } from "../../../../store/index.js";
import { ModelSelectors, DocumentSelectors } from "../../../../store/index.js";
import {
	type RequestSelectorMapNG as RERequestSelectorMap,
	DefaultRequestSelectorMapNG as REDefaultRequestSelectorMap
} from "../../requestSelectorMap.js";

const ACTIVITY_ID = "activity-1";
const OVERVIEW_MODEL_ID = "AvailableOM";
export const SOURCE_DOC_REF = "prod-1";

export function stubRequestSelectorMap(constraint?: Query.Operator, links?: Query.QueryLink[]): RERequestSelectorMap {
	const query: Query.QueryRoot = {
		targetDocumentModel: "Category_DM",
		projectionName: "document",
		paging: { pageNumber: 0, pageSize: 20 },
		fields: ["/Category/Name"],
		constraint,
		links
	};
	const request: QueryJsonRpc2Request = {
		jsonrpc: "2.0",
		method: "QUERY",
		id: "q1",
		params: { query }
	};

	return {
		...REDefaultRequestSelectorMap,
		queryCandidates: () => () => request,
		queryLinks: () => () => request
	};
}

function makeAvailableDataHolder(
	sourceDocRef: string | undefined
): RelationshipEngineDataHolder.AvailableItemsDataHolder {
	return {
		descriptor: { type: "available", feature: "relationship", instanceId: "1" },
		dirty: false,
		loadingState: "loaded",
		savingState: "not_saved",
		slices: {
			id: "1",
			uiConfiguration: {
				relationshipName: "ProductCategory",
				targetRole: "category",
				component: {
					componentType: "DualPaneSelection",
					availableItemsOverviewModel: OVERVIEW_MODEL_ID
				}
			},
			sourceEntity: { docRef: sourceDocRef ?? null, role: "source" },
			formModelPath: null
		}
	};
}

export function makeConfig(): OERequestSelectorMap.LoadListDocumentsConfig {
	return {
		activityId: ACTIVITY_ID,
		documentModel: { header: { id: "Category_DM" } } as DocumentModel,
		overviewModel: { header: { id: OVERVIEW_MODEL_ID } } as OverviewModel,
		query: {
			id: "q1",
			type: "LIST_DOCUMENTS",
			targetDocumentModel: "Category_DM",
			paging: { pageNumbers: [0], pageSize: 20 },
			fields: ["/Category/Name"]
		}
	};
}

export function mockSelectors(
	parentDocument: object | undefined,
	options: { sourceDocRef?: string | undefined; rootDocRef?: string } = {}
): void {
	// A bare destructuring default would collapse an explicit `sourceDocRef: undefined` back to
	// SOURCE_DOC_REF, defeating callers that need to simulate a holder with no source document.
	const sourceDocRef = "sourceDocRef" in options ? options.sourceDocRef : SOURCE_DOC_REF;
	const { rootDocRef } = options;
	const dataHolder = makeAvailableDataHolder(sourceDocRef);
	const activity: Partial<Activity> = { dataHolders: [dataHolder] };

	vi.spyOn(ActivitySelectors, "activityById").mockReturnValue(() => activity as Activity);
	vi.spyOn(ModelSelectors, "sourceDocumentModelName").mockReturnValue(() => "Product_DM");
	vi.spyOn(ModelSelectors, "sourceDocumentModel").mockReturnValue(() => productDocumentModel());
	vi.spyOn(ModelSelectors, "isExcludeMode").mockReturnValue(() => false);
	vi.spyOn(DocumentSelectors, "document").mockReturnValue(() => parentDocument);
	vi.spyOn(DocumentSelectors, "rootDocRef").mockReturnValue(() => rootDocRef);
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
