// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { vi, test, expect, describe, afterEach } from "vitest";

import type { ModelGraph, RelationshipModel } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { RelationshipEngineEvents } from "../../../models/index.js";
import { RelationshipEngineActions } from "../actions.js";
import { ChangelogSelectors } from "../selectors/changelog.js";
import { ModelSelectors } from "../selectors/model.js";

import { onLinkAddedRequestedMiddleware } from "./onLinkAddedRequested.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_NAME = "TestRel";
const SOURCE_ROLE = "source";
const TARGET_ROLE = "target";
const SOURCE_DOC_REF = "src-1";
const TARGET_DOC_REF = "tgt-1";
const TARGET_DOC_MODEL = "TargetModel";
const INSTANCE_ID = "instance-1";
const NESTED_INSTANCE_ID = "NestedUiModel__TableListEditModal";

function availableDescriptor(instanceId: string) {
	return { type: "available", feature: "relationship", instanceId };
}

function availableItemsHolder(instanceId: string) {
	return {
		descriptor: availableDescriptor(instanceId),
		slices: {
			id: instanceId,
			sourceEntity: { docRef: SOURCE_DOC_REF, role: SOURCE_ROLE },
			formModelPath: null,
			uiConfiguration: { relationshipName: RELATIONSHIP_NAME, targetRole: TARGET_ROLE, component: {} }
		},
		data: { documents: [{ id: TARGET_DOC_REF, modelId: TARGET_DOC_MODEL }] }
	};
}

function buildRelationshipModel(duplicatesAllowed: boolean): RelationshipModel {
	return {
		header: { id: RELATIONSHIP_NAME, modelType: "relationship", modelVersion: "1" },
		content: { duplicatesAllowed, entityCharacteristics: [] }
	};
}

/** The model graph is only consulted by tests that let the real model selectors resolve the relationship model. */
function stateWithAvailableItemsHolder(instanceId: string, relationshipModels: RelationshipModel[] = []): object {
	const modelGraph: ModelGraph = { documentModels: [], composeDocumentModels: [], relationshipModels };

	return {
		activities: {
			[ACTIVITY_ID]: { id: ACTIVITY_ID, dataHolders: [availableItemsHolder(instanceId)] }
		},
		models: { applicationModel: {}, modelGraph, models: {} }
	};
}

function stubGroupAndLinkForm(alreadyAdded: readonly string[]) {
	vi.spyOn(ModelSelectors, "groupPath").mockReturnValue(() => undefined);
	vi.spyOn(ModelSelectors, "linkFormModel").mockReturnValue(() => undefined);
	vi.spyOn(ChangelogSelectors, "lifecycleStatesByDoc").mockReturnValue(() => ({
		added: alreadyAdded,
		removed: [],
		withdrawn: [],
		inherited: []
	}));
}

/** Stubs the relationship model lookup itself, so duplicate handling is driven by the stub. */
function stubSelectors(duplicatesAllowed: boolean, alreadyAdded: readonly string[]) {
	stubGroupAndLinkForm(alreadyAdded);
	vi.spyOn(ModelSelectors, "relationshipModel").mockReturnValue(
		() =>
			({ content: { duplicatesAllowed } }) as unknown as ReturnType<ReturnType<typeof ModelSelectors.relationshipModel>>
	);
	vi.spyOn(ModelSelectors, "isExcludeMode").mockReturnValue(() => false);
}

function stubSelectorsForModelGraphLookup() {
	stubGroupAndLinkForm([]);
	vi.spyOn(ModelSelectors, "relationshipModel").mockReturnValue(() => undefined);
}

function addLinkAction(instanceId: string) {
	return RelationshipEngineActions.Events.onDraftingRowClicked({
		activityId: ACTIVITY_ID,
		documentId: TARGET_DOC_REF,
		linkId: undefined,
		dataHolderDescriptor: availableDescriptor(instanceId),
		customEvent: RelationshipEngineEvents.ADD_LINK
	});
}

function dispatchThroughMiddleware(state: object, instanceId: string) {
	const dispatch = vi.fn();
	const next = vi.fn((a: unknown) => a);
	const store = { getState: () => state, dispatch };

	onLinkAddedRequestedMiddleware(store as never)(next)(addLinkAction(instanceId));

	return { dispatch, next };
}

function dispatchAddLink() {
	return dispatchThroughMiddleware(stateWithAvailableItemsHolder(INSTANCE_ID), INSTANCE_ID);
}

const expectedLinkAdded = expect.objectContaining({
	type: RelationshipEngineActions.Events.linkAdded.type,
	payload: expect.objectContaining({
		activityId: ACTIVITY_ID,
		docRef: TARGET_DOC_REF,
		linkRef: expect.objectContaining({
			linkDescriptor: {
				relationshipModel: RELATIONSHIP_NAME,
				entities: [
					{ role: SOURCE_ROLE, docRef: SOURCE_DOC_REF },
					{ role: TARGET_ROLE, docRef: TARGET_DOC_REF }
				]
			}
		})
	})
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe("com.mgmtp.a12.relationshipengine-core.store.middlewares.onLinkAddedRequested", () => {
	describe("duplicate handling", () => {
		test("duplicates not allowed: a doc already added in this session is not added again", () => {
			stubSelectors(false, [TARGET_DOC_REF]);

			const { dispatch, next } = dispatchAddLink();

			expect(next).toHaveBeenCalledTimes(1);
			expect(dispatch).not.toHaveBeenCalled();
		});

		test("duplicates allowed: a doc already added in this session is added again", () => {
			stubSelectors(true, [TARGET_DOC_REF]);

			const { dispatch } = dispatchAddLink();

			expect(dispatch).toHaveBeenCalledWith(expectedLinkAdded);
		});

		test("duplicates not allowed: a doc not yet added is added", () => {
			stubSelectors(false, ["other-doc"]);

			const { dispatch } = dispatchAddLink();

			expect(ChangelogSelectors.lifecycleStatesByDoc).toHaveBeenCalledWith(
				ACTIVITY_ID,
				SOURCE_DOC_REF,
				RELATIONSHIP_NAME,
				TARGET_ROLE
			);
			expect(dispatch).toHaveBeenCalledWith(expectedLinkAdded);
		});
	});

	describe("target document snapshot of a nested data holder", () => {
		test("captures the target document snapshot when the relationship allows duplicates", () => {
			stubSelectorsForModelGraphLookup();

			const state = stateWithAvailableItemsHolder(NESTED_INSTANCE_ID, [buildRelationshipModel(true)]);

			const { dispatch } = dispatchThroughMiddleware(state, NESTED_INSTANCE_ID);

			expect(dispatch).toHaveBeenCalledWith(
				expect.objectContaining({
					payload: expect.objectContaining({ targetDocumentModelName: TARGET_DOC_MODEL })
				})
			);
		});

		test("omits the target document snapshot when the relationship disallows duplicates", () => {
			stubSelectorsForModelGraphLookup();

			const state = stateWithAvailableItemsHolder(NESTED_INSTANCE_ID, [buildRelationshipModel(false)]);

			const { dispatch } = dispatchThroughMiddleware(state, NESTED_INSTANCE_ID);

			expect(dispatch).toHaveBeenCalledWith(
				expect.objectContaining({
					payload: expect.objectContaining({ targetDocument: undefined, targetDocumentModelName: undefined })
				})
			);
		});
	});
});
