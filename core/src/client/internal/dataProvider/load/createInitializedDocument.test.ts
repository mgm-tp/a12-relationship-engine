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

import { runSaga } from "redux-saga";
import { vi, test, expect, describe, afterEach } from "vitest";

import { ActivitySelectors, ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";
import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { createInitializedDocument } from "./createInitializedDocument.js";

const ACTIVITY_ID = "test-activity";
const DOC_REF = "MyDocumentModel_NEW_1";
const FORM_MODEL_NAME = "MyForm";
const DOCUMENT_MODEL_NAME = "MyDocumentModel";
const FIELD_NAME = "myField";
const INITIAL_VALUE = "hello";

function fakeField(name: string): DocumentModel.Field {
	return { id: name, name, type: "Field", fieldType: { type: "StringType" } } as DocumentModel.Field;
}

function fakeDocumentModel(): DocumentModel & { generatedCodeAccessor: object } {
	return {
		header: { id: DOCUMENT_MODEL_NAME, modelType: "document", modelVersion: "1" },
		content: {
			modelInfo: {},
			modelConfig: { timeZone: "UTC" },
			documentUniquenessCriteria: [],
			modelRoot: {
				id: "__root__",
				name: "__root__",
				type: "Group",
				repeatability: 1,
				elements: [fakeField(FIELD_NAME)]
			}
		},
		generatedCodeAccessor: {}
	};
}

function fakeFormModel(preProcessing: FormModel.OpenDocumentPreProcessing = "NONE"): FormModel {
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
			fieldConfiguration: {
				fieldMap: {
					[FIELD_NAME]: {
						elementRef: FIELD_NAME,
						elementPath: [{ elementName: FIELD_NAME }],
						initialValueTyped: INITIAL_VALUE
					}
				}
			},
			groupConfiguration: { groupMap: {} },
			defaults: {},
			dependentScreenElements: {},
			openNewDocumentPreProcessing: preProcessing
		}
	};
}

function stateWithModel(formModel: FormModel | undefined): object {
	return {
		models: {
			applicationModel: {},
			modelGraph: { documentModels: [] },
			models: {
				...(formModel ? { [FORM_MODEL_NAME]: formModel } : {}),
				[DOCUMENT_MODEL_NAME]: fakeDocumentModel()
			}
		}
	};
}

async function run(state: object, targetModelId: string = DOCUMENT_MODEL_NAME) {
	return runSaga({ getState: () => state, dispatch: () => undefined }, createInitializedDocument, {
		activityId: ACTIVITY_ID,
		docRef: DOC_REF,
		targetModelId
	}).toPromise();
}

describe("com.mgmtp.a12.relationshipengine-core.client.dataProvider.load.createInitializedDocument", () => {
	afterEach(() => vi.restoreAllMocks());

	test("yields the Form Model's initialValue in the document body", async () => {
		vi.spyOn(ActivitySelectors, "activityPropById").mockReturnValue(() => undefined);
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
			{ modelType: "form", name: FORM_MODEL_NAME }
		]);

		const result = await run(stateWithModel(fakeFormModel()));

		expect(result).toMatchObject({ [FIELD_NAME]: INITIAL_VALUE });
	});

	test("the document body carries no id/modelId envelope", async () => {
		vi.spyOn(ActivitySelectors, "activityPropById").mockReturnValue(() => undefined);
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
			{ modelType: "form", name: FORM_MODEL_NAME }
		]);

		const result = await run(stateWithModel(fakeFormModel()));

		expect(result).not.toHaveProperty("id");
		expect(result).not.toHaveProperty("modelId");
	});

	test("returns {} without throwing when no form model resolves for the activity", async () => {
		vi.spyOn(ActivitySelectors, "activityPropById").mockReturnValue(() => undefined);
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => []);

		const result = await run(stateWithModel(undefined));

		expect(result).toEqual({});
	});

	test("returns {} when the resolved Form Model targets a different document model than targetModelId", async () => {
		vi.spyOn(ActivitySelectors, "activityPropById").mockReturnValue(() => undefined);
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
			{ modelType: "form", name: FORM_MODEL_NAME }
		]);

		const result = await run(stateWithModel(fakeFormModel()), "SomeOtherDocumentModel");

		expect(result).toEqual({});
	});
});
