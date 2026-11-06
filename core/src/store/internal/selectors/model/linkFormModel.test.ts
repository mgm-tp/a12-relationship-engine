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

import type { Model, ModelMap } from "@com.mgmtp.a12.client/client-core";
import type { ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";

import { linkFormModel, linkFormModelByName } from "./linkFormModel.js";

const ACTIVITY_ID = "test-activity";
const LINK_FORM_MODEL_NAME = "LinkForm";
const DOCUMENT_MODEL_NAME = "LinkDocumentModel";
const DESCRIPTOR = { type: "selected", feature: "relationship", instanceId: "instance-1" };

function fakeFormModel(id: string, documentModelName: string | undefined): FormModel {
	return {
		header: {
			id,
			modelType: "form",
			modelVersion: "1",
			modelReferences: documentModelName ? [{ modelType: "document", reference: documentModelName }] : undefined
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

function fakeDocumentModel(id: string): Model.DocumentAndValidationModel {
	return {
		header: { id, modelType: "document", modelVersion: "1" },
		content: {
			modelInfo: {},
			modelConfig: { timeZone: "UTC" },
			documentUniquenessCriteria: [],
			modelRoot: { id, name: id, type: "Group", repeatability: 1, elements: [] }
		},
		generatedCodeAccessor: {
			getValidator: () => undefined,
			getCalculator: () => undefined,
			getMetaModel: () => undefined
		}
	};
}

function modelGraphWithLinkForm(): ModelGraph {
	return {
		documentModels: [],
		composeDocumentModels: [],
		relationshipModels: [],
		genericModels: [{ type: "form", modelId: LINK_FORM_MODEL_NAME }]
	};
}

function stateWithSelectedItemsDataHolder(linkFormModelName: string | undefined, models: ModelMap): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				dataHolders: [
					{
						descriptor: DESCRIPTOR,
						slices: {
							uiConfiguration: { component: linkFormModelName ? { linkFormModel: linkFormModelName } : undefined }
						}
					}
				]
			}
		},
		models: { applicationModel: {}, modelGraph: modelGraphWithLinkForm(), models }
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.model.linkFormModel", () => {
	describe("linkFormModel", () => {
		test("resolves the full bundle from the matching data holder's linkFormModel configuration", () => {
			const models = {
				[LINK_FORM_MODEL_NAME]: fakeFormModel(LINK_FORM_MODEL_NAME, DOCUMENT_MODEL_NAME),
				[DOCUMENT_MODEL_NAME]: fakeDocumentModel(DOCUMENT_MODEL_NAME)
			};
			const state = stateWithSelectedItemsDataHolder(LINK_FORM_MODEL_NAME, models);

			const result = linkFormModel(ACTIVITY_ID, DESCRIPTOR)(state);

			expect(result?.formModel).toBe(models[LINK_FORM_MODEL_NAME]);
			expect(result?.documentModel.header.id).toBe(DOCUMENT_MODEL_NAME);
		});

		test("returns undefined when the data holder has no linkFormModel configured", () => {
			const state = stateWithSelectedItemsDataHolder(undefined, {});

			expect(linkFormModel(ACTIVITY_ID, DESCRIPTOR)(state)).toBeUndefined();
		});

		test("returns undefined when the model graph has no matching generic form model", () => {
			const state = stateWithSelectedItemsDataHolder("UnknownLinkForm", {});

			expect(linkFormModel(ACTIVITY_ID, DESCRIPTOR)(state)).toBeUndefined();
		});
	});

	describe("linkFormModelByName", () => {
		test("resolves the full bundle by explicit model name, without requiring a data holder", () => {
			const models = {
				[LINK_FORM_MODEL_NAME]: fakeFormModel(LINK_FORM_MODEL_NAME, DOCUMENT_MODEL_NAME),
				[DOCUMENT_MODEL_NAME]: fakeDocumentModel(DOCUMENT_MODEL_NAME)
			};
			const state = { activities: {}, models: { applicationModel: {}, modelGraph: modelGraphWithLinkForm(), models } };

			const result = linkFormModelByName(LINK_FORM_MODEL_NAME)(state);

			expect(result?.formModel).toBe(models[LINK_FORM_MODEL_NAME]);
			expect(result?.documentModel.header.id).toBe(DOCUMENT_MODEL_NAME);
		});

		test("returns undefined when no model name is given", () => {
			const state = {
				activities: {},
				models: { applicationModel: {}, modelGraph: modelGraphWithLinkForm(), models: {} }
			};

			expect(linkFormModelByName(undefined)(state)).toBeUndefined();
		});

		test("returns undefined when the referenced document model cannot be resolved", () => {
			const models = { [LINK_FORM_MODEL_NAME]: fakeFormModel(LINK_FORM_MODEL_NAME, undefined) };
			const state = { activities: {}, models: { applicationModel: {}, modelGraph: modelGraphWithLinkForm(), models } };

			expect(linkFormModelByName(LINK_FORM_MODEL_NAME)(state)).toBeUndefined();
		});
	});
});
