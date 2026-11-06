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

// NOTE: unlike the dropdown selector tests, this file deliberately does NOT `vi.mock` the local
// model module — it builds real state fixtures so `uiModelsReselect`'s actual body
// (form-model-descriptor lookup, reference filter, `isRelationshipUiModel` guard) executes.
import { vi, test, expect, describe, afterEach } from "vitest";

import type { ModelReference } from "@com.mgmtp.a12.base/base-model-api";
import type { ModelMap } from "@com.mgmtp.a12.client/client-core";
import { ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";
import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";

import type { RelationshipUiModel } from "../../../../models/index.js";

import { uiModels, uiModelByName } from "./uiModel.js";

const ACTIVITY_ID = "test-activity";
const FORM_MODEL_NAME = "MyForm";
const UI_MODEL_NAME = "MyRelationshipUiModel";
const OTHER_UI_MODEL_NAME = "InvalidRelationshipUiModel";
const RELATIONSHIP_NAME = "TestRelationship";
const TARGET_ROLE = "targetRole";

function fakeFormModel(modelReferences: ModelReference[] | undefined): FormModel {
	return {
		header: { id: FORM_MODEL_NAME, modelType: "form", modelVersion: "1", modelReferences },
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

function fakeRelationshipUiModel(id: string): RelationshipUiModel {
	return {
		header: { id, modelType: "relationship-ui", modelVersion: "1" },
		content: {
			relationshipName: RELATIONSHIP_NAME,
			targetRole: TARGET_ROLE,
			component: { componentType: "DropDownSelection", selectedItemsOverviewModel: "SomeOverviewModel" }
		}
	};
}

function stateWithModels(models: ModelMap): object {
	return { activities: {}, models: { applicationModel: {}, modelGraph: {}, models } };
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.model.uiModel", () => {
	describe("uiModels", () => {
		afterEach(() => vi.restoreAllMocks());

		test("returns an empty array when the activity has no form model descriptor", () => {
			vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => []);

			expect(uiModels(ACTIVITY_ID)(stateWithModels({}))).toEqual([]);
		});

		test("returns an empty array when the form model carries no relationship-ui references", () => {
			vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
				{ modelType: "form", name: FORM_MODEL_NAME }
			]);
			const models = { [FORM_MODEL_NAME]: fakeFormModel(undefined) };

			expect(uiModels(ACTIVITY_ID)(stateWithModels(models))).toEqual([]);
		});

		test("resolves the relationship UI models referenced from the form model (real reselect body)", () => {
			vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
				{ modelType: "form", name: FORM_MODEL_NAME }
			]);
			const modelReferences = [{ modelType: "relationship-ui", purpose: "relationship-ui", reference: UI_MODEL_NAME }];
			const models = {
				[FORM_MODEL_NAME]: fakeFormModel(modelReferences),
				[UI_MODEL_NAME]: fakeRelationshipUiModel(UI_MODEL_NAME)
			};

			const result = uiModels(ACTIVITY_ID)(stateWithModels(models));

			expect(result).toEqual([fakeRelationshipUiModel(UI_MODEL_NAME)]);
		});

		test("filters out a referenced model that fails the isRelationshipUiModel guard", () => {
			vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
				{ modelType: "form", name: FORM_MODEL_NAME }
			]);
			const modelReferences = [
				{ modelType: "relationship-ui", purpose: "relationship-ui", reference: UI_MODEL_NAME },
				{ modelType: "relationship-ui", purpose: "relationship-ui", reference: OTHER_UI_MODEL_NAME }
			];
			const models = {
				[FORM_MODEL_NAME]: fakeFormModel(modelReferences),
				[UI_MODEL_NAME]: fakeRelationshipUiModel(UI_MODEL_NAME),
				[OTHER_UI_MODEL_NAME]: {
					header: { id: OTHER_UI_MODEL_NAME, modelType: "form", modelVersion: "1" },
					content: {}
				}
			};

			const result = uiModels(ACTIVITY_ID)(stateWithModels(models));

			expect(result).toEqual([fakeRelationshipUiModel(UI_MODEL_NAME)]);
		});

		test("ignores model-reference entries with a non-matching purpose", () => {
			vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
				{ modelType: "form", name: FORM_MODEL_NAME }
			]);
			const modelReferences = [{ modelType: "relationship-ui", purpose: "other-purpose", reference: UI_MODEL_NAME }];
			const models = {
				[FORM_MODEL_NAME]: fakeFormModel(modelReferences),
				[UI_MODEL_NAME]: fakeRelationshipUiModel(UI_MODEL_NAME)
			};

			expect(uiModels(ACTIVITY_ID)(stateWithModels(models))).toEqual([]);
		});
	});

	describe("uiModelByName", () => {
		test("resolves a single relationship UI model by name", () => {
			const models = { [UI_MODEL_NAME]: fakeRelationshipUiModel(UI_MODEL_NAME) };

			expect(uiModelByName(UI_MODEL_NAME)(stateWithModels(models))).toEqual(fakeRelationshipUiModel(UI_MODEL_NAME));
		});

		test("returns undefined when the named model is not a relationship UI model", () => {
			const models = { [FORM_MODEL_NAME]: fakeFormModel(undefined) };

			expect(uiModelByName(FORM_MODEL_NAME)(stateWithModels(models))).toBeUndefined();
		});
	});
});
