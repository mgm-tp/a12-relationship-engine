// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { it, expect, describe } from "vitest";

import { assertDeletionSafety } from "../internal/test-support/graph-validators.js";
import type { ModelIndex, IndexedModel } from "../internal/test-support/model-index.js";
import { assertChildHasQueryShape } from "../internal/test-support/query-shape-validator.js";

import { getRowActivation } from "./fixture-utils.js";
import {
	requireModel,
	annotationsOf,
	modelReferencesOf,
	runLocationExtraction,
	LOCATION_QUERY_MODEL_ID,
	LOCATION_SELECTED_OVERVIEW_ID,
	LOCATION_GENERATED_DOCUMENT_ID
} from "./location-dualpane-fixture.js";

describe("DualPane CHILD extraction without keepModels", () => {
	it("non-keepModels DualPane CHILD selected overview mutated to query-backed in place", () => {
		const result = runLocationExtraction(false);
		const selectedOverview = requireModel(
			result.findSurvivingById(LOCATION_SELECTED_OVERVIEW_ID),
			LOCATION_SELECTED_OVERVIEW_ID
		);
		const queryModel = requireModel(result.findSurvivingById(LOCATION_QUERY_MODEL_ID), LOCATION_QUERY_MODEL_ID);

		expect(modelReferencesOf(selectedOverview)).toEqual([
			{ purpose: "query-model-for-overview", modelType: "query", reference: LOCATION_QUERY_MODEL_ID }
		]);
		expect(result.addedModels.map((model) => model.header.id)).not.toContain(`${LOCATION_SELECTED_OVERVIEW_ID}-edit`);
		expect(queryModel.header.modelType).toBe("query");
		expect(getRowActivation(selectedOverview)).toEqual({ type: "event", event: "event_delete_link" });
		assertChildHasQueryShape(queryModel);
	});

	it("non-keepModels DualPane CHILD generated document queued for deletion", () => {
		const result = runLocationExtraction(false);

		expect(result.deletedIds).not.toHaveLength(0);
		expect(result.deletedIds).toHaveLength(1);
		expect(result.deletedIds).toEqual([LOCATION_GENERATED_DOCUMENT_ID]);
	});

	it("non-keepModels DualPane CHILD bindingConfiguration annotation removed from form", () => {
		const result = runLocationExtraction(false);

		expect(annotationsOf(result.updatedForm).some((annotation) => annotation.name === "bindingConfiguration")).toBe(
			false
		);
	});

	it("non-keepModels DualPane CHILD legacy bindingReference entries pruned", () => {
		const result = runLocationExtraction(false);
		const bindingReferences = modelReferencesOf(result.updatedForm).filter(
			(reference) => reference.purpose === "bindingReference"
		);

		expect(bindingReferences).toHaveLength(0);
		expect(modelReferencesOf(result.updatedForm)).toEqual(
			expect.arrayContaining([expect.objectContaining({ purpose: "relationship-ui", modelType: "relationship-ui" })])
		);
	});

	it("non-keepModels DualPane CHILD no surviving reference to deleted generated doc", () => {
		const result = runLocationExtraction(false);
		const selectedOverview = requireModel(
			result.findSurvivingById(LOCATION_SELECTED_OVERVIEW_ID),
			LOCATION_SELECTED_OVERVIEW_ID
		);
		const deletedGeneratedIds = result.deletedIds.filter((id) => id.endsWith("____generated"));

		expect(result.deletedIds).not.toHaveLength(0);
		expect(deletedGeneratedIds).not.toHaveLength(0);
		expect(result.addedModels.map((model) => model.header.id)).not.toContain(LOCATION_GENERATED_DOCUMENT_ID);
		expect(
			modelReferencesOf(selectedOverview).some((reference) => reference.reference === LOCATION_GENERATED_DOCUMENT_ID)
		).toBe(false);
		assertDeletionSafety(result.index as ModelIndex<IndexedModel>, deletedGeneratedIds);
	});
});
