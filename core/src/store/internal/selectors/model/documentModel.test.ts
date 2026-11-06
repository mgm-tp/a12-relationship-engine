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

import type { Model } from "@com.mgmtp.a12.client/client-core";

import { sourceDocumentModel, targetDocumentModel } from "./documentModel.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_NAME = "TestRelationship";
const SOURCE_ROLE = "sourceRole";
const TARGET_ROLE = "targetRole";
const SOURCE_DOCUMENT_MODEL_NAME = "SourceDocumentModel";
const TARGET_DOCUMENT_MODEL_NAME = "TargetDocumentModel";

const DESCRIPTOR = { type: "selected", feature: "relationship", instanceId: "instance-1" };

function fakeDocumentModel(modelId: string): Model.DocumentAndValidationModel {
	return {
		header: { id: modelId, modelType: "document", modelVersion: "1" },
		content: {
			modelInfo: {},
			modelConfig: { timeZone: "UTC" },
			documentUniquenessCriteria: [],
			modelRoot: { id: modelId, name: modelId, type: "Group", repeatability: 1, elements: [] }
		},
		generatedCodeAccessor: {
			getValidator: () => undefined,
			getCalculator: () => undefined,
			getMetaModel: () => undefined
		}
	};
}

function stateWithRelationshipDataHolder(dataHolderSlices: object | undefined): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				dataHolders: dataHolderSlices
					? [
							{
								descriptor: DESCRIPTOR,
								slices: dataHolderSlices
							}
						]
					: []
			}
		},
		models: {
			applicationModel: {},
			modelGraph: {
				documentModels: [],
				composeDocumentModels: [],
				relationshipModels: [
					{
						header: { id: RELATIONSHIP_NAME },
						content: {
							entityCharacteristics: [
								{ role: SOURCE_ROLE, documentModel: SOURCE_DOCUMENT_MODEL_NAME },
								{ role: TARGET_ROLE, documentModel: TARGET_DOCUMENT_MODEL_NAME }
							]
						}
					}
				]
			},
			models: {
				[SOURCE_DOCUMENT_MODEL_NAME]: fakeDocumentModel(SOURCE_DOCUMENT_MODEL_NAME),
				[TARGET_DOCUMENT_MODEL_NAME]: fakeDocumentModel(TARGET_DOCUMENT_MODEL_NAME)
			}
		}
	};
}

function relationshipDataHolderSlices(): object {
	return {
		uiConfiguration: { relationshipName: RELATIONSHIP_NAME, targetRole: TARGET_ROLE },
		sourceEntity: { docRef: null, role: SOURCE_ROLE }
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.model.documentModel", () => {
	describe("sourceDocumentModel", () => {
		test("resolves the document model referenced by the source role", () => {
			const state = stateWithRelationshipDataHolder(relationshipDataHolderSlices());
			const result = sourceDocumentModel(ACTIVITY_ID, DESCRIPTOR)(state);

			expect(result?.header.id).toBe(SOURCE_DOCUMENT_MODEL_NAME);
		});

		test("returns undefined when no matching data holder exists", () => {
			const state = stateWithRelationshipDataHolder(undefined);
			const result = sourceDocumentModel(ACTIVITY_ID, DESCRIPTOR)(state);

			expect(result).toBeUndefined();
		});

		test("returns undefined when the activity does not exist", () => {
			const state = stateWithRelationshipDataHolder(relationshipDataHolderSlices());
			const result = sourceDocumentModel("missing-activity", DESCRIPTOR)(state);

			expect(result).toBeUndefined();
		});
	});

	describe("targetDocumentModel", () => {
		test("resolves the document model referenced by the target role", () => {
			const state = stateWithRelationshipDataHolder(relationshipDataHolderSlices());
			const result = targetDocumentModel(ACTIVITY_ID, DESCRIPTOR)(state);

			expect(result?.header.id).toBe(TARGET_DOCUMENT_MODEL_NAME);
		});

		test("returns undefined when no matching data holder exists", () => {
			const state = stateWithRelationshipDataHolder(undefined);
			const result = targetDocumentModel(ACTIVITY_ID, DESCRIPTOR)(state);

			expect(result).toBeUndefined();
		});

		test("returns undefined when the relationship model is not found in the model graph", () => {
			const state = stateWithRelationshipDataHolder({
				uiConfiguration: { relationshipName: "UnknownRelationship", targetRole: TARGET_ROLE },
				sourceEntity: { docRef: null, role: SOURCE_ROLE }
			});
			const result = targetDocumentModel(ACTIVITY_ID, DESCRIPTOR)(state);

			expect(result).toBeUndefined();
		});
	});
});
