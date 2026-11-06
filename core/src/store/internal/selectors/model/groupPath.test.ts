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

import type { ModelPath } from "@com.mgmtp.a12.base/base-model-api";
import type { ModelMap } from "@com.mgmtp.a12.client/client-core";
import { ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";
import { type Models, type FormModel, FormEngineSelectors } from "@com.mgmtp.a12.formengine/formengine-core";
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { groupPath } from "./groupPath.js";

const ACTIVITY_ID = "test-activity";
const AVAILABLE_DESCRIPTOR = { type: "available", feature: "relationship", instanceId: "inst-1" };
const FORM_MODEL_NAME = "RootForm";
const DOCUMENT_MODEL_NAME = "RootDocumentModel";

// Deeply-nested screens/screenElements make full builder composition unwieldy, so the merge is cast back below.
function fakeFormModel(overrides: DeepPartial<FormModel> = {}): FormModel {
	const defaultContent: FormModel.Content = {
		subHeaderBox: { id: "subHeaderBox" },
		footerBox: { id: "footerBox" },
		screens: [],
		fieldConfiguration: { fieldMap: {} },
		groupConfiguration: { groupMap: {} },
		defaults: {},
		dependentScreenElements: {}
	};

	return {
		header: { id: FORM_MODEL_NAME, modelType: "form", modelVersion: "1", ...overrides.header },
		content: { ...defaultContent, ...overrides.content }
	} as FormModel;
}

function detachedRepeatFormModel(uiModelId: string, groupPathValue: ModelPath): FormModel {
	return fakeFormModel({
		content: {
			screens: [
				{
					id: "screen-1",
					name: "screen-1",
					screenElements: [
						{
							type: "DetachedRepeat",
							id: "repeat-1",
							name: "repeat-1",
							groupRef: "group-1",
							groupPath: groupPathValue,
							repeatOverviewColumn: [],
							detailScreen: { id: "detail-screen", name: "detail-screen", screenElements: [] },
							annotations: [{ name: "a12-relationship-ui-model-reference", value: uiModelId }]
						}
					]
				}
			]
		}
	});
}

function fakeDocumentModel(): DocumentModel {
	return {
		header: { id: DOCUMENT_MODEL_NAME, modelType: "document", modelVersion: "1" },
		content: {
			modelInfo: {},
			modelConfig: { timeZone: "UTC" },
			documentUniquenessCriteria: [],
			modelRoot: { id: "Root", name: "Root", type: "Group", repeatability: 1, elements: [] }
		}
	};
}

function engineModelsWith(formModel: FormModel): Models {
	return { formModel, documentModel: fakeDocumentModel() };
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

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.model.groupPath", () => {
	afterEach(() => vi.restoreAllMocks());

	test("returns undefined when no matching data holder exists, or the form model cannot be resolved", () => {
		vi.spyOn(FormEngineSelectors, "models").mockReturnValue(() => undefined);
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => []);
		const noDataHolderState = {
			activities: { [ACTIVITY_ID]: { dataHolders: [] } },
			models: { applicationModel: {}, modelGraph: {}, models: {} }
		};

		expect(groupPath(ACTIVITY_ID, AVAILABLE_DESCRIPTOR)(noDataHolderState)).toBeUndefined();

		const slices = { id: "MyRepeat__AvailableItems" };
		expect(
			groupPath(ACTIVITY_ID, AVAILABLE_DESCRIPTOR)(stateWithDataHolder(AVAILABLE_DESCRIPTOR, slices))
		).toBeUndefined();
	});

	test("resolves the DetachedRepeat's own groupPath directly, without walking the document model", () => {
		const repeatGroupPath = [{ elementName: "SomePath" }];
		vi.spyOn(FormEngineSelectors, "models").mockReturnValue(() =>
			engineModelsWith(detachedRepeatFormModel("MyRepeat", repeatGroupPath))
		);
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => []);
		const slices = { id: "MyRepeat__AvailableItems" };

		expect(groupPath(ACTIVITY_ID, AVAILABLE_DESCRIPTOR)(stateWithDataHolder(AVAILABLE_DESCRIPTOR, slices))).toEqual(
			repeatGroupPath
		);
	});
});
