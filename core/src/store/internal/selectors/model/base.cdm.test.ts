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

import type { ModelMap } from "@com.mgmtp.a12.client/client-core";
import { ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";
import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";

import { isCdmActivity } from "./base.js";

const ACTIVITY_ID = "test-activity";
const PARENT_ACTIVITY_ID = "parent-activity";
const FORM_MODEL_NAME = "MyForm";
const DOCUMENT_MODEL_NAME = "MyDocumentModel";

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

function stateWithActivity(
	activity: object | undefined,
	extraActivities: Record<string, object> = {},
	models: ModelMap = {},
	composeDocumentModels: ReadonlyArray<{ modelId: string }> = []
): object {
	return {
		activities: { ...(activity ? { [ACTIVITY_ID]: activity } : {}), ...extraActivities },
		models: {
			applicationModel: {},
			modelGraph: { documentModels: [], composeDocumentModels, relationshipModels: [] },
			models
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.model.base.isCdmActivity", () => {
	afterEach(() => vi.restoreAllMocks());

	test("returns false when the activity does not exist", () => {
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => []);

		expect(isCdmActivity(ACTIVITY_ID)(stateWithActivity(undefined))).toBe(false);
	});

	test("returns false when the activity has no instance descriptor, even with a CDM form model", () => {
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
			{ modelType: "form", name: FORM_MODEL_NAME }
		]);
		const activity = { descriptor: { instance: undefined }, dataHolders: [] };
		const models = { [FORM_MODEL_NAME]: fakeFormModel(FORM_MODEL_NAME, DOCUMENT_MODEL_NAME) };

		expect(
			isCdmActivity(ACTIVITY_ID)(stateWithActivity(activity, {}, models, [{ modelId: DOCUMENT_MODEL_NAME }]))
		).toBe(false);
	});

	test("returns true when the form model references a compose-document-model listed in the model graph", () => {
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
			{ modelType: "form", name: FORM_MODEL_NAME }
		]);
		const activity = { descriptor: { instance: "doc-1" }, dataHolders: [] };
		const models = { [FORM_MODEL_NAME]: fakeFormModel(FORM_MODEL_NAME, DOCUMENT_MODEL_NAME) };

		expect(
			isCdmActivity(ACTIVITY_ID)(stateWithActivity(activity, {}, models, [{ modelId: DOCUMENT_MODEL_NAME }]))
		).toBe(true);
	});

	test("falls back to the parent activity's CDM state when the form model is not a compose document model", () => {
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => []);
		const activity = { descriptor: { instance: "doc-1" }, initiatingActivityId: PARENT_ACTIVITY_ID, dataHolders: [] };
		const parentActivity = {
			descriptor: {},
			dataHolders: [{ descriptor: {}, data: { cddState: {} } }]
		};

		expect(isCdmActivity(ACTIVITY_ID)(stateWithActivity(activity, { [PARENT_ACTIVITY_ID]: parentActivity }))).toBe(
			true
		);
	});

	test("returns false when neither the form model nor the parent activity indicate CDM usage", () => {
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => []);
		const activity = { descriptor: { instance: "doc-1" }, initiatingActivityId: PARENT_ACTIVITY_ID, dataHolders: [] };
		const parentActivity = { descriptor: {}, dataHolders: [{ descriptor: {}, data: {} }] };

		expect(isCdmActivity(ACTIVITY_ID)(stateWithActivity(activity, { [PARENT_ACTIVITY_ID]: parentActivity }))).toBe(
			false
		);
	});
});
