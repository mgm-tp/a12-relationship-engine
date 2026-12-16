// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { afterEach, describe, expect, test, vi } from "vitest";

import { ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";

import {
	ACTIVITY_ID,
	CHILD_DOC_REF,
	CHILD_ROLE,
	DECLARED_DOCUMENT_MODEL,
	ENTRY,
	fakeDocumentModel,
	fakeLinkFormModel,
	fakeRelationshipUiModel,
	fakeSourceFormModel,
	MISMATCHED_DOCUMENT_MODEL,
	PARENT_DOC_REF,
	PARENT_ROLE,
	SCENE_FORM_MODEL_NAME,
	SOURCE_FORM_MODEL_NAME,
	stateWith,
	UI_MODEL_FORM_MODEL_NAME,
	UI_MODEL_NAME,
	widgetConfiguredDataHolder,
	WIDGET_FORM_MODEL_NAME
} from "./resolvedLinkFormModel.fixtures.js";
import { resolvedLinkFormModel } from "./resolvedLinkFormModel.js";

afterEach(() => {
	vi.restoreAllMocks();
});

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.model.resolvedLinkFormModel", () => {
	test("resolves via the widget's own linkFormModel configuration", () => {
		const state = stateWith({
			dataHolders: [widgetConfiguredDataHolder(CHILD_ROLE, CHILD_DOC_REF, WIDGET_FORM_MODEL_NAME)],
			genericFormModelNames: [WIDGET_FORM_MODEL_NAME],
			models: {
				[WIDGET_FORM_MODEL_NAME]: fakeLinkFormModel(WIDGET_FORM_MODEL_NAME, DECLARED_DOCUMENT_MODEL),
				[DECLARED_DOCUMENT_MODEL]: fakeDocumentModel(DECLARED_DOCUMENT_MODEL)
			}
		});

		const result = resolvedLinkFormModel(ACTIVITY_ID, ENTRY)(state);

		expect(result?.formModel.header.id).toBe(WIDGET_FORM_MODEL_NAME);
		expect(result?.documentModel.header.id).toBe(DECLARED_DOCUMENT_MODEL);
		expect(result?.sourceRole).toBe(CHILD_ROLE);
	});

	test("resolves via the UI model's linkFormModel when no data holder exists", () => {
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
			{ modelType: "form", name: SOURCE_FORM_MODEL_NAME }
		]);
		const state = stateWith({
			genericFormModelNames: [UI_MODEL_FORM_MODEL_NAME],
			declaredLinkDocumentModel: DECLARED_DOCUMENT_MODEL,
			models: {
				[SOURCE_FORM_MODEL_NAME]: fakeSourceFormModel(UI_MODEL_NAME),
				[UI_MODEL_NAME]: fakeRelationshipUiModel(UI_MODEL_FORM_MODEL_NAME),
				[UI_MODEL_FORM_MODEL_NAME]: fakeLinkFormModel(UI_MODEL_FORM_MODEL_NAME, DECLARED_DOCUMENT_MODEL),
				[DECLARED_DOCUMENT_MODEL]: fakeDocumentModel(DECLARED_DOCUMENT_MODEL)
			}
		});

		const result = resolvedLinkFormModel(ACTIVITY_ID, ENTRY)(state);

		expect(result?.formModel.header.id).toBe(UI_MODEL_FORM_MODEL_NAME);
		expect(result?.documentModel.header.id).toBe(DECLARED_DOCUMENT_MODEL);
		expect(result?.sourceRole).toBe(CHILD_ROLE);
	});

	test("falls through to the scene tier when the UI model's form fails the declared-model guard", () => {
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
			{ modelType: "form", name: SOURCE_FORM_MODEL_NAME }
		]);
		vi.spyOn(ClientModelSelectors, "modelInScene").mockReturnValue(
			() => fakeLinkFormModel(SCENE_FORM_MODEL_NAME, DECLARED_DOCUMENT_MODEL) as never
		);
		const state = stateWith({
			genericFormModelNames: [UI_MODEL_FORM_MODEL_NAME],
			declaredLinkDocumentModel: DECLARED_DOCUMENT_MODEL,
			models: {
				[SOURCE_FORM_MODEL_NAME]: fakeSourceFormModel(UI_MODEL_NAME),
				[UI_MODEL_NAME]: fakeRelationshipUiModel(UI_MODEL_FORM_MODEL_NAME),
				[UI_MODEL_FORM_MODEL_NAME]: fakeLinkFormModel(UI_MODEL_FORM_MODEL_NAME, MISMATCHED_DOCUMENT_MODEL),
				[MISMATCHED_DOCUMENT_MODEL]: fakeDocumentModel(MISMATCHED_DOCUMENT_MODEL),
				[DECLARED_DOCUMENT_MODEL]: fakeDocumentModel(DECLARED_DOCUMENT_MODEL)
			}
		});

		const result = resolvedLinkFormModel(ACTIVITY_ID, ENTRY)(state);

		expect(result?.formModel.header.id).toBe(SCENE_FORM_MODEL_NAME);
		expect(result?.documentModel.header.id).toBe(DECLARED_DOCUMENT_MODEL);
		expect(result?.sourceRole).toBe(CHILD_ROLE);
	});

	test("resolves via the scene when no data holder and no UI model exist", () => {
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => []);
		vi.spyOn(ClientModelSelectors, "modelInScene").mockReturnValue(
			() => fakeLinkFormModel(SCENE_FORM_MODEL_NAME, DECLARED_DOCUMENT_MODEL) as never
		);
		const state = stateWith({
			declaredLinkDocumentModel: DECLARED_DOCUMENT_MODEL,
			models: { [DECLARED_DOCUMENT_MODEL]: fakeDocumentModel(DECLARED_DOCUMENT_MODEL) }
		});

		const result = resolvedLinkFormModel(ACTIVITY_ID, ENTRY)(state);

		expect(result?.formModel.header.id).toBe(SCENE_FORM_MODEL_NAME);
		expect(result?.documentModel.header.id).toBe(DECLARED_DOCUMENT_MODEL);
		expect(result?.sourceRole).toBe(CHILD_ROLE);
	});

	test("returns undefined when no tier resolves a form", () => {
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => []);
		vi.spyOn(ClientModelSelectors, "modelInScene").mockReturnValue(() => undefined);
		const state = stateWith({});

		expect(resolvedLinkFormModel(ACTIVITY_ID, ENTRY)(state)).toBeUndefined();
	});

	test("returns undefined for the inferred tiers when the activity descriptor is not a ParentLinkDescriptor", () => {
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
			{ modelType: "form", name: SOURCE_FORM_MODEL_NAME }
		]);
		vi.spyOn(ClientModelSelectors, "modelInScene").mockReturnValue(() => undefined);
		const state = stateWith({
			activityDescriptor: {},
			genericFormModelNames: [UI_MODEL_FORM_MODEL_NAME],
			declaredLinkDocumentModel: DECLARED_DOCUMENT_MODEL,
			models: {
				[SOURCE_FORM_MODEL_NAME]: fakeSourceFormModel(UI_MODEL_NAME),
				[UI_MODEL_NAME]: fakeRelationshipUiModel(UI_MODEL_FORM_MODEL_NAME),
				[UI_MODEL_FORM_MODEL_NAME]: fakeLinkFormModel(UI_MODEL_FORM_MODEL_NAME, DECLARED_DOCUMENT_MODEL),
				[DECLARED_DOCUMENT_MODEL]: fakeDocumentModel(DECLARED_DOCUMENT_MODEL)
			}
		});

		expect(resolvedLinkFormModel(ACTIVITY_ID, ENTRY)(state)).toBeUndefined();
	});

	test("prefers the widget's own configuration even when an inferred form also matches", () => {
		vi.spyOn(ClientModelSelectors, "modelDescriptorsByActivityId").mockReturnValue(() => [
			{ modelType: "form", name: SOURCE_FORM_MODEL_NAME }
		]);
		const state = stateWith({
			dataHolders: [widgetConfiguredDataHolder(PARENT_ROLE, PARENT_DOC_REF, WIDGET_FORM_MODEL_NAME)],
			genericFormModelNames: [WIDGET_FORM_MODEL_NAME, UI_MODEL_FORM_MODEL_NAME],
			declaredLinkDocumentModel: DECLARED_DOCUMENT_MODEL,
			models: {
				[WIDGET_FORM_MODEL_NAME]: fakeLinkFormModel(WIDGET_FORM_MODEL_NAME, MISMATCHED_DOCUMENT_MODEL),
				[MISMATCHED_DOCUMENT_MODEL]: fakeDocumentModel(MISMATCHED_DOCUMENT_MODEL),
				[SOURCE_FORM_MODEL_NAME]: fakeSourceFormModel(UI_MODEL_NAME),
				[UI_MODEL_NAME]: fakeRelationshipUiModel(UI_MODEL_FORM_MODEL_NAME),
				[UI_MODEL_FORM_MODEL_NAME]: fakeLinkFormModel(UI_MODEL_FORM_MODEL_NAME, DECLARED_DOCUMENT_MODEL),
				[DECLARED_DOCUMENT_MODEL]: fakeDocumentModel(DECLARED_DOCUMENT_MODEL)
			}
		});

		const result = resolvedLinkFormModel(ACTIVITY_ID, ENTRY)(state);

		expect(result?.formModel.header.id).toBe(WIDGET_FORM_MODEL_NAME);
		expect(result?.documentModel.header.id).toBe(MISMATCHED_DOCUMENT_MODEL);
		expect(result?.sourceRole).toBe(PARENT_ROLE);
	});
});
