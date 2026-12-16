// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { ModelGraph, RelationshipModel } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { isExcludeMode } from "./base.js";

const RELATIONSHIP_NAME = "TestRelationship";
const OTHER_RELATIONSHIP_NAME = "OtherRelationship";
const ACTIVITY_ID = "test-activity";
const OTHER_ACTIVITY_ID = "other-activity";

function buildRelationshipModel(id: string, duplicatesAllowed: boolean): RelationshipModel {
	return {
		header: { id, modelType: "relationship", modelVersion: "1" },
		content: {
			duplicatesAllowed,
			entityCharacteristics: []
		}
	};
}

function stateWithModelGraph(relationshipModels: RelationshipModel[]): object {
	const modelGraph: ModelGraph = { documentModels: [], composeDocumentModels: [], relationshipModels };

	return { activities: {}, models: { applicationModel: {}, modelGraph, models: {} } };
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.model.base.isExcludeMode", () => {
	test("returns true when the relationship model allows duplicates", () => {
		const state = stateWithModelGraph([buildRelationshipModel(RELATIONSHIP_NAME, true)]);

		expect(isExcludeMode(ACTIVITY_ID, RELATIONSHIP_NAME)(state)).toBe(true);
	});

	test("returns false when the relationship model disallows duplicates", () => {
		const state = stateWithModelGraph([buildRelationshipModel(RELATIONSHIP_NAME, false)]);

		expect(isExcludeMode(ACTIVITY_ID, RELATIONSHIP_NAME)(state)).toBe(false);
	});

	test("returns false when the relationship name is not present in the model graph", () => {
		const state = stateWithModelGraph([buildRelationshipModel(OTHER_RELATIONSHIP_NAME, true)]);

		expect(isExcludeMode(ACTIVITY_ID, RELATIONSHIP_NAME)(state)).toBe(false);
	});

	test("is independent of activityId, including when no activity state is present at all", () => {
		const state = stateWithModelGraph([buildRelationshipModel(RELATIONSHIP_NAME, true)]);

		expect(isExcludeMode(ACTIVITY_ID, RELATIONSHIP_NAME)(state)).toBe(true);
		expect(isExcludeMode(OTHER_ACTIVITY_ID, RELATIONSHIP_NAME)(state)).toBe(true);
	});

	test("resolves two relationships in the same graph independently", () => {
		const state = stateWithModelGraph([
			buildRelationshipModel(RELATIONSHIP_NAME, true),
			buildRelationshipModel(OTHER_RELATIONSHIP_NAME, false)
		]);

		expect(isExcludeMode(ACTIVITY_ID, RELATIONSHIP_NAME)(state)).toBe(true);
		expect(isExcludeMode(ACTIVITY_ID, OTHER_RELATIONSHIP_NAME)(state)).toBe(false);
	});
});
