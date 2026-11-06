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
import { ActivitySelectors, ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";
import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";

import { rootFormModel } from "./rootFormModel.js";

const ACTIVITY_ID = "test-activity";
const FORM_MODEL_NAME = "MyForm";
const DOCUMENT_MODEL_NAME = "MyDocumentModel";
const CDM_FORM_MODEL_NAME = "CdmForm";
const CDM_DOCUMENT_MODEL_NAME = "CdmDocumentModel";

function mockRootDocumentModelName(modelName: string | undefined): void {
	vi.spyOn(ActivitySelectors, "activityPropById").mockReturnValue(() => modelName);
}

function fakeFormModel(id: string, documentModelName: string): FormModel {
	return {
		header: {
			id,
			modelType: "form",
			modelVersion: "1",
			modelReferences: [{ modelType: "document", reference: documentModelName }]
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

function fakeDocumentAndValidationModel(modelId: string): Model.DocumentAndValidationModel {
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

function stateWithModels(models: ModelMap): object {
	return { models: { applicationModel: {}, modelGraph: { documentModels: [] }, models } };
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.model.rootFormModel", () => {
	afterEach(() => vi.restoreAllMocks());

	test("resolves the form model together with its document-and-validation model", () => {
		mockRootDocumentModelName(undefined);
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
			{ modelType: "form", name: FORM_MODEL_NAME }
		]);
		const models: ModelMap = {
			[FORM_MODEL_NAME]: fakeFormModel(FORM_MODEL_NAME, DOCUMENT_MODEL_NAME),
			[DOCUMENT_MODEL_NAME]: fakeDocumentAndValidationModel(DOCUMENT_MODEL_NAME)
		};

		const result = rootFormModel(ACTIVITY_ID)(stateWithModels(models));

		expect(result?.formModel.header.id).toBe(FORM_MODEL_NAME);
		expect(result?.documentAndValidationModel.header.id).toBe(DOCUMENT_MODEL_NAME);
	});

	test("returns undefined when the activity has no form-model descriptor", () => {
		mockRootDocumentModelName(undefined);
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => []);

		expect(rootFormModel(ACTIVITY_ID)(stateWithModels({}))).toBeUndefined();
	});

	test("returns undefined when the referenced document model is not a document-and-validation model", () => {
		mockRootDocumentModelName(undefined);
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
			{ modelType: "form", name: FORM_MODEL_NAME }
		]);
		const models: ModelMap = {
			[FORM_MODEL_NAME]: fakeFormModel(FORM_MODEL_NAME, DOCUMENT_MODEL_NAME)
		};

		expect(rootFormModel(ACTIVITY_ID)(stateWithModels(models))).toBeUndefined();
	});

	test("resolves the drafting entity's own form, not the CDM-root's, when both are form descriptors in scene", () => {
		mockRootDocumentModelName(DOCUMENT_MODEL_NAME);
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
			{ modelType: "form", name: CDM_FORM_MODEL_NAME, documentModel: CDM_DOCUMENT_MODEL_NAME },
			{ modelType: "form", name: FORM_MODEL_NAME, documentModel: DOCUMENT_MODEL_NAME }
		]);
		const models: ModelMap = {
			[CDM_FORM_MODEL_NAME]: fakeFormModel(CDM_FORM_MODEL_NAME, CDM_DOCUMENT_MODEL_NAME),
			[CDM_DOCUMENT_MODEL_NAME]: fakeDocumentAndValidationModel(CDM_DOCUMENT_MODEL_NAME),
			[FORM_MODEL_NAME]: fakeFormModel(FORM_MODEL_NAME, DOCUMENT_MODEL_NAME),
			[DOCUMENT_MODEL_NAME]: fakeDocumentAndValidationModel(DOCUMENT_MODEL_NAME)
		};

		const result = rootFormModel(ACTIVITY_ID)(stateWithModels(models));

		expect(result?.formModel.header.id).toBe(FORM_MODEL_NAME);
		expect(result?.documentAndValidationModel.header.id).toBe(DOCUMENT_MODEL_NAME);
	});
});
