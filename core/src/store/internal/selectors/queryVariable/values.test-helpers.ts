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

import type { Model, ModelMap } from "@com.mgmtp.a12.client/client-core";
import { ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";
import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";

import { RelationshipEngineDataHolder } from "../../dataHolder.js";

export const ACTIVITY_ID = "test-activity";
const FORM_MODEL_NAME = "Product-form";
export const DOCUMENT_MODEL_NAME = "Product-document";
export const DOC_REF = "Product-document/doc-1";
const QUERY_MODEL_NAME = "Candidates-query";
const RELATIONSHIP_NAME = "ProductCategory";
export const HOLDER_DESCRIPTOR = RelationshipEngineDataHolder.DropdownSelectionDataHolder.createDescriptor("1");

const TYPE_PLACEHOLDER = `\${${DOCUMENT_MODEL_NAME}, [/Properties/type]}`;

/**
 * Builds the store state the value selector reads: the given document behind a dropdown data
 * holder whose query carries `placeholder`, plus the models that resolve the holder's source.
 */
export function stateWith(sourceDocument: object | undefined, placeholder: string = TYPE_PLACEHOLDER): object {
	return stateWithDocumentModel(sourceDocument, DOCUMENT_MODEL_NAME, placeholder);
}

/** Same as {@link stateWith}, but the model's own `header.id` deliberately differs from its ModelMap key. */
export function stateWithDivergentDocumentModelId(sourceDocument: object | undefined): object {
	return stateWithDocumentModel(sourceDocument, DOCUMENT_MODEL_NAME, TYPE_PLACEHOLDER, DIVERGENT_HEADER_ID);
}

export const DIVERGENT_HEADER_ID = "Product-document-v2";

function stateWithDocumentModel(
	sourceDocument: object | undefined,
	modelMapKey: string,
	placeholder: string,
	headerId: string = modelMapKey
): object {
	vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
		{ modelType: "form", name: FORM_MODEL_NAME }
	]);

	const models: ModelMap = {
		[FORM_MODEL_NAME]: formModel(),
		[modelMapKey]: documentModel(headerId),
		[QUERY_MODEL_NAME]: queryModel(placeholder) as ModelMap[string]
	};

	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				descriptor: { instance: DOC_REF },
				dataHolders: sourceDocument ? [documentGraphHolder(sourceDocument), dropdownHolder()] : [dropdownHolder()]
			}
		},
		models: {
			applicationModel: {},
			modelGraph: { documentModels: [], relationshipModels: [relationshipModel()] },
			models
		}
	};
}

function documentGraphHolder(sourceDocument: object): object {
	return {
		descriptor: { type: "document_graph", feature: "relationship" },
		data: {
			documents: {
				byDocRef: {
					[DOC_REF]: {
						docRef: DOC_REF,
						document: sourceDocument,
						documentModelName: DOCUMENT_MODEL_NAME,
						loadingState: "loaded"
					}
				}
			},
			links: { byId: {}, linkIdsByDocId: {} },
			changelogIndex: 0
		}
	};
}

function dropdownHolder(): object {
	return {
		descriptor: HOLDER_DESCRIPTOR,
		slices: {
			id: "instance-1",
			uiConfiguration: { relationshipName: RELATIONSHIP_NAME, targetRole: "Category" },
			sourceEntity: { docRef: DOC_REF, role: "Product" },
			availableItemsQueryModel: QUERY_MODEL_NAME
		}
	};
}

function relationshipModel(): object {
	return {
		header: { id: RELATIONSHIP_NAME, modelType: "relationship", modelVersion: "1" },
		content: {
			entityCharacteristics: [
				{ role: "Product", documentModel: DOCUMENT_MODEL_NAME },
				{ role: "Category", documentModel: "Category-document" }
			]
		}
	};
}

function queryModel(placeholder: string): object {
	return {
		header: { id: QUERY_MODEL_NAME, modelType: "query", modelVersion: "1" },
		content: {
			targetDocumentModel: "Category-document",
			projectionName: "document",
			paging: { pageNumber: 0, pageSize: 20 },
			constraint: { operator: "exact_match", field: "/Properties/accepted", value: placeholder }
		}
	};
}

function formModel(): FormModel {
	return {
		header: {
			id: FORM_MODEL_NAME,
			modelType: "form",
			modelVersion: "1",
			modelReferences: [{ modelType: "document", reference: DOCUMENT_MODEL_NAME }]
		},
		content: {
			subHeaderBox: { id: "subHeaderBox" },
			footerBox: { id: "footerBox" },
			screens: [],
			fieldConfiguration: { fieldMap: {} },
			groupConfiguration: { groupMap: {} },
			defaults: {},
			dependentScreenElements: {}
		}
	};
}

function documentModel(headerId: string): Model.DocumentAndValidationModel {
	return {
		header: { id: headerId, modelType: "document", modelVersion: "1" },
		content: {
			modelInfo: {},
			modelConfig: { timeZone: "UTC" },
			documentUniquenessCriteria: [],
			modelRoot: {
				id: "RootGroup",
				name: "RootGroup",
				type: "Group",
				repeatability: 1,
				elements: [
					{
						id: "G7",
						name: "Properties",
						type: "Group",
						repeatability: 1,
						elements: [
							{ id: "F1", name: "type", type: "Field", fieldType: { type: "StringType" } },
							{ id: "F2", name: "name", type: "Field", fieldType: { type: "StringType" } }
						]
					},
					{
						id: "G8",
						name: "Variants",
						type: "Group",
						repeatability: 5,
						elements: [{ id: "F3", name: "color", type: "Field", fieldType: { type: "StringType" } }]
					}
				]
			}
		},
		generatedCodeAccessor: {
			getValidator: () => undefined,
			getCalculator: () => undefined,
			getMetaModel: () => undefined
		}
	} as unknown as Model.DocumentAndValidationModel;
}
