// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, test, beforeEach, expect } from "vitest";
import { legacy_configureStore as configureStore, type MockStore } from "redux-mock-store";

import { type ActivityMap } from "@com.mgmtp.a12.client/client-core";

import { type Relationship } from "../../../../internal/relationship/relationship.js";
import { RelationshipSelectors } from "../../../../internal/relationship/selectors.js";
import {
	ACTIVITY_ID,
	CANDIDATE_OVERVIEW_MODEL_ID,
	COMPONENT_CONFIG,
	COMPONENT_CONFIG_FORM_MODEL_FIRST,
	createActivitySlice,
	createModelSlice,
	LINK_OVERVIEW_MODEL_ID
} from "../../../mocks/relationships/mocks.js";
import { type ModelState } from "../../../utils/models.js";

describe("com.mgmtp.a12.relationshipengine-core.lib.extensions.relationship.RelationshipSelectors", () => {
	describe("overviewModels", () => {
		describe(
			"Given a store with an activity matching a form scene " + "and the form model contains a relationship binding",
			() => {
				let store = setupStore();

				beforeEach(() => {
					store = setupStore();
				});

				describe("and given the activity ID, a component configuration of the binding", () => {
					describe("and 'link' as resultDocumentModelType", () => {
						test("returns the link overview model of the component", () => {
							executeTests({
								componentConfig: COMPONENT_CONFIG_FORM_MODEL_FIRST,
								resultDocumentModelType: "link",
								expectedModelId: LINK_OVERVIEW_MODEL_ID
							});

							executeTests({
								componentConfig: COMPONENT_CONFIG,
								resultDocumentModelType: "link",
								expectedModelId: LINK_OVERVIEW_MODEL_ID
							});
						});
					});

					describe("and 'candidate' as resultDocumentModelType", () => {
						test("returns the candidate overview model of the component", () => {
							executeTests({
								componentConfig: COMPONENT_CONFIG_FORM_MODEL_FIRST,
								resultDocumentModelType: "candidate",
								expectedModelId: CANDIDATE_OVERVIEW_MODEL_ID
							});

							executeTests({
								componentConfig: COMPONENT_CONFIG,
								resultDocumentModelType: "candidate",
								expectedModelId: CANDIDATE_OVERVIEW_MODEL_ID
							});
						});
					});

					function executeTests(params: {
						componentConfig: Relationship.ComponentConfiguration;
						resultDocumentModelType: "candidate" | "link";
						expectedModelId: string;
					}) {
						const selection = RelationshipSelectors.overviewModels({
							componentConfig: params.componentConfig,
							activityId: ACTIVITY_ID,
							resultDocumentModelType: params.resultDocumentModelType
						})(store.getState());

						expect(selection.loadingState).to.be.equal("loaded");
						if (selection.loadingState === "loaded") {
							expect(selection.overviewModel.header.id).to.be.equal(params.expectedModelId);
						}
					}
				});
			}
		);
	});
});

function setupStore(): MockStore<object> {
	return configureStore<{ activities: ActivityMap; models: ModelState }>()({
		activities: createActivitySlice(),
		models: createModelSlice()
	});
}
