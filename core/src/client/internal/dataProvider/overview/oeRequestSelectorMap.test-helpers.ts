// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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
