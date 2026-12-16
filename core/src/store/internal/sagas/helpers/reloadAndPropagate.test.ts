// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { combineReducers } from "redux";
import { expectSaga } from "redux-saga-test-plan";
import { all, call } from "typed-redux-saga";
import { vi, test, describe, beforeEach, afterEach } from "vitest";

import { ModelPath } from "@com.mgmtp.a12.base/base-model-api";
import { type Activity, ActivityActions, ActivityReducers } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import { RelationshipEngineActions } from "../../actions.js";
import { ModelSelectors } from "../../selectors/model.js";
import { SourceEntitySelectors, type SourceEntityUpdate } from "../../selectors/sourceEntity.js";

import { reloadAndPropagate, type ReloadAndPropagateOptions } from "./reloadAndPropagate.js";

const ACTIVITY_ID = "test-activity";
const REQUESTED_DESCRIPTOR: Activity.DataHolderDescriptor = { type: "selected", relationship: "TestRel" };
const OTHER_DESCRIPTOR: Activity.DataHolderDescriptor = { type: "selected", relationship: "OtherRel" };
const SOURCE_ENTITY_UPDATE: SourceEntityUpdate = {
	descriptor: { type: "available" },
	sourceEntity: { docRef: "src-1", role: "source" }
};

function dataHolder(descriptor: Activity.DataHolderDescriptor): Activity.DataHolder {
	return { descriptor, slices: {}, dirty: false, loadingState: "loaded", savingState: "not_saved" };
}

/** A store that really applies lock/unlock, which the activity lock spins on. */
function storeWith(...dataHolders: Activity.DataHolder[]) {
	// The default data holder carries the activity descriptor; the error reducer targets it.
	const activity = { id: ACTIVITY_ID, descriptor: {}, dataHolders: [dataHolder({}), ...dataHolders] };

	return {
		reducer: combineReducers({ activities: ActivityReducers.createActivityReducers() }),
		state: { activities: { [ACTIVITY_ID]: activity } }
	};
}

function reloadCompletionFor(
	descriptor: Activity.DataHolderDescriptor
): Action<RelationshipEngineActions.Commands.SetDataHoldersPayload> {
	return RelationshipEngineActions.Commands.setDataHolders({ activityId: ACTIVITY_ID, dataHolders: [{ descriptor }] });
}

function loadRequestFor(descriptor: Activity.DataHolderDescriptor): Action<ActivityActions.LoadDataPayload> {
	return ActivityActions.loadData({ activityId: ACTIVITY_ID, dataHolderDescriptors: [descriptor] });
}

/** The put that follows the reload wait — its presence tells us the saga moved past the race. */
function continuedPastReload(): Action<RelationshipEngineActions.Commands.SetSourceEntitiesPayload> {
	return RelationshipEngineActions.Commands.setSourceEntities({
		activityId: ACTIVITY_ID,
		updates: [SOURCE_ENTITY_UPDATE]
	});
}

const CDM_OPTIONS = {
	groupPath: ModelPath.fromString("/locations"),
	docRef: "src-1",
	relationshipName: "TestRel"
};

/** Turns the activity into a CDM one, so the sub-document-graph load runs after the reload. */
function mockCdmActivity(): void {
	vi.spyOn(ModelSelectors, "isCdmActivity").mockReturnValue(() => true);
	vi.spyOn(ModelSelectors, "rootDocumentModel").mockReturnValue(
		() =>
			({
				documentModel: { header: { id: "RootDocumentModel" } }
			}) as ReturnType<ReturnType<typeof ModelSelectors.rootDocumentModel>>
	);
}

function runReload(descriptor: Activity.DataHolderDescriptor, options: ReloadAndPropagateOptions = {}) {
	const { reducer, state } = storeWith(dataHolder(descriptor));

	return expectSaga(reloadAndPropagate, ACTIVITY_ID, [dataHolder(descriptor)], options).withReducer(reducer, state);
}

/** Both reloads start together, so the second one can only proceed once the first released the lock. */
function runConcurrentReloads(options: ReloadAndPropagateOptions = {}) {
	const holders = [dataHolder(REQUESTED_DESCRIPTOR), dataHolder(OTHER_DESCRIPTOR)];
	const { reducer, state } = storeWith(...holders);

	return expectSaga(function* concurrentReloads() {
		yield* all(holders.map((holder) => call(reloadAndPropagate, ACTIVITY_ID, [holder], options)));
	}).withReducer(reducer, state);
}

function subtreeStartedFor(docRef: string): Action<RelationshipEngineActions.Commands.LoadSubDocumentGraphs.Params> {
	return RelationshipEngineActions.Commands.loadSubDocumentGraphs.started({
		activityId: ACTIVITY_ID,
		subtrees: [
			{
				relationshipName: CDM_OPTIONS.relationshipName,
				groupPath: CDM_OPTIONS.groupPath,
				docRef,
				targetDocumentModel: "RootDocumentModel"
			}
		]
	});
}

beforeEach(() => {
	vi.spyOn(ModelSelectors, "isCdmActivity").mockReturnValue(() => false);
	vi.spyOn(SourceEntitySelectors, "updates").mockReturnValue(() => [SOURCE_ENTITY_UPDATE]);
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe("com.mgmtp.a12.relationshipengine-core.store.sagas.helpers.reloadAndPropagate", () => {
	test("continues once the requested data holder reports back", async () => {
		await runReload(REQUESTED_DESCRIPTOR)
			.dispatch(reloadCompletionFor(REQUESTED_DESCRIPTOR))
			.put(continuedPastReload())
			.silentRun();
	});

	test("keeps waiting when another data holder of the same activity reports back", async () => {
		await runReload(REQUESTED_DESCRIPTOR)
			.dispatch(reloadCompletionFor(OTHER_DESCRIPTOR))
			.not.put(continuedPastReload())
			.silentRun();
	});

	test("continues on a failed load", async () => {
		await runReload(REQUESTED_DESCRIPTOR)
			.dispatch(ActivityActions.error({ activityId: ACTIVITY_ID, operationType: "loading", error: new Error("boom") }))
			.put(continuedPastReload())
			.silentRun();
	});

	test("releases the lock without propagating once the activity was closed during the reload", async () => {
		await runReload(REQUESTED_DESCRIPTOR)
			.dispatch(ActivityActions.cancel({ activityId: ACTIVITY_ID }))
			.put.like({ action: { type: ActivityActions.unlock.type, payload: { activityId: ACTIVITY_ID } } })
			.not.put(continuedPastReload())
			.silentRun();
	});

	test("holds a concurrent reload of the same activity until the first one reported back", async () => {
		await runConcurrentReloads()
			.put(loadRequestFor(REQUESTED_DESCRIPTOR))
			.not.put(loadRequestFor(OTHER_DESCRIPTOR))
			.silentRun();
	});

	test("keeps holding the lock while the sub-document-graph load of a CDM activity runs", async () => {
		mockCdmActivity();

		await runConcurrentReloads(CDM_OPTIONS)
			.dispatch(reloadCompletionFor(REQUESTED_DESCRIPTOR))
			.put(subtreeStartedFor(CDM_OPTIONS.docRef))
			.not.put(loadRequestFor(OTHER_DESCRIPTOR))
			.silentRun();
	});

	test("releases the lock so the concurrent reload runs after the first one reported back", async () => {
		await runConcurrentReloads()
			.dispatch(reloadCompletionFor(REQUESTED_DESCRIPTOR))
			.put(loadRequestFor(OTHER_DESCRIPTOR))
			.silentRun();
	});
});
