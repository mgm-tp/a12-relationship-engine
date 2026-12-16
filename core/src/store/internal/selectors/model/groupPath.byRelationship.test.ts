// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { vi, test, expect, describe, afterEach } from "vitest";

import type { Model } from "@com.mgmtp.a12.client/client-core";
import { ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";
import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";

import { groupPathByRelationship } from "./groupPath.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_NAME = "TestRelationship";
const FORM_MODEL_NAME = "RootForm";
const DOCUMENT_MODEL_NAME = "RootDocumentModel";

function fakeFormModel(): FormModel {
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

function cdmDocumentModel(): Model.DocumentAndValidationModel {
	return {
		header: {
			id: DOCUMENT_MODEL_NAME,
			modelType: "document",
			modelVersion: "1",
			annotations: [{ name: "cdm.queryRoot", value: "true" }]
		},
		content: {
			modelInfo: {},
			modelConfig: { timeZone: "UTC" },
			documentUniquenessCriteria: [],
			modelRoot: {
				id: "Root",
				name: "Root",
				type: "Group",
				repeatability: 1,
				elements: [
					{
						type: "Group",
						id: "Target",
						name: "Target",
						repeatability: 1,
						elements: [],
						annotations: [{ name: "cdm.relationship", value: RELATIONSHIP_NAME }]
					}
				]
			}
		},
		generatedCodeAccessor: {
			getValidator: () => undefined,
			getCalculator: () => undefined,
			getMetaModel: () => undefined
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.model.groupPath.groupPathByRelationship", () => {
	afterEach(() => vi.restoreAllMocks());

	test("resolves the CDM path directly by relationship name, without requiring a data holder", () => {
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
			{ modelType: "form", name: FORM_MODEL_NAME }
		]);
		const models = { [FORM_MODEL_NAME]: fakeFormModel(), [DOCUMENT_MODEL_NAME]: cdmDocumentModel() };
		const state = {
			activities: { [ACTIVITY_ID]: { dataHolders: [] } },
			models: {
				applicationModel: {},
				modelGraph: { documentModels: [], composeDocumentModels: [], relationshipModels: [] },
				models
			}
		};

		expect(groupPathByRelationship(ACTIVITY_ID, RELATIONSHIP_NAME)(state)).toEqual([{ elementName: "Target" }]);
	});

	test("returns undefined when the root document model is not yet loaded", () => {
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => []);
		const state = {
			activities: { [ACTIVITY_ID]: { dataHolders: [] } },
			models: {
				applicationModel: {},
				modelGraph: { documentModels: [], composeDocumentModels: [], relationshipModels: [] },
				models: {}
			}
		};

		expect(groupPathByRelationship(ACTIVITY_ID, RELATIONSHIP_NAME)(state)).toBeUndefined();
	});
});
