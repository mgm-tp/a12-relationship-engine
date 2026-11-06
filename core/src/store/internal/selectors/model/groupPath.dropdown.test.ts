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

import { vi, test, expect, describe, afterEach } from "vitest";

import type { Model, ModelMap } from "@com.mgmtp.a12.client/client-core";
import { ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";
import { type Models, type FormModel, FormEngineSelectors } from "@com.mgmtp.a12.formengine/formengine-core";
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { groupPath } from "./groupPath.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_NAME = "TestRelationship";
const DROPDOWN_DESCRIPTOR = { type: "dropdown_selection", feature: "relationship", instanceId: "inst-2" };
const FORM_MODEL_NAME = "RootForm";
const DOCUMENT_MODEL_NAME = "RootDocumentModel";

function dropdownBoundFormModel(uiModelId: string): FormModel {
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
			fieldConfiguration: { fieldMap: {} },
			groupConfiguration: { groupMap: {} },
			defaults: {},
			dependentScreenElements: {},
			screens: [
				{
					id: "screen-1",
					name: "screen-1",
					screenElements: [
						{
							type: "Section",
							id: "section-1",
							name: "section-1",
							screenElements: [],
							annotations: [{ name: "a12-relationship-ui-model-reference", value: uiModelId }]
						}
					]
				}
			]
		}
	};
}

// Deeply-nested elements make full builder composition unwieldy, so the merge is cast back to the strict shape below.
function cdmDocumentModel(
	overrides: DeepPartial<Model.DocumentAndValidationModel> = {}
): Model.DocumentAndValidationModel {
	return {
		header: { id: DOCUMENT_MODEL_NAME, modelType: "document", modelVersion: "1", ...overrides.header },
		content: {
			modelInfo: {},
			modelConfig: { timeZone: "UTC" },
			documentUniquenessCriteria: [],
			modelRoot: { id: "Root", name: "Root", type: "Group", repeatability: 1, elements: [] },
			...overrides.content
		},
		generatedCodeAccessor: {
			getValidator: () => undefined,
			getCalculator: () => undefined,
			getMetaModel: () => undefined
		}
	} as Model.DocumentAndValidationModel;
}

function engineModelsWith(formModel: FormModel): Models {
	const documentModel: DocumentModel = cdmDocumentModel();

	return { formModel, documentModel };
}

function stateWithDataHolder(descriptor: object, slices: object, models: ModelMap = {}): object {
	return {
		activities: { [ACTIVITY_ID]: { dataHolders: [{ descriptor, slices }] } },
		models: {
			applicationModel: {},
			modelGraph: { documentModels: [], composeDocumentModels: [], relationshipModels: [] },
			models
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.model.groupPath (dropdown/CDM walk)", () => {
	afterEach(() => vi.restoreAllMocks());

	test("resolves the dropdown group path via the recursive CDM-annotation tree walk when the bound element is not a DetachedRepeat", () => {
		const formModel = dropdownBoundFormModel("MyDropdown");
		vi.spyOn(FormEngineSelectors, "models").mockReturnValue(() => engineModelsWith(formModel));
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
			{ modelType: "form", name: FORM_MODEL_NAME }
		]);
		const documentModel = cdmDocumentModel({
			header: { annotations: [{ name: "cdm.queryRoot", value: "true" }] },
			content: {
				modelRoot: {
					elements: [
						{
							type: "Group",
							id: "Intermediate",
							name: "Intermediate",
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
					]
				}
			}
		});
		const models = { [FORM_MODEL_NAME]: formModel, [DOCUMENT_MODEL_NAME]: documentModel };
		const slices = { id: "MyDropdown__DropdownSelection", uiConfiguration: { relationshipName: RELATIONSHIP_NAME } };

		const state = stateWithDataHolder(DROPDOWN_DESCRIPTOR, slices, models);
		expect(groupPath(ACTIVITY_ID, DROPDOWN_DESCRIPTOR)(state)).toEqual([
			{ elementName: "Intermediate" },
			{ elementName: "Target" }
		]);
	});
});
