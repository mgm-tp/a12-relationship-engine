// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import deepEqual from "fast-deep-equal";
import type { SagaGenerator } from "typed-redux-saga";
import { put, take, race, select, call } from "typed-redux-saga";

import type { ModelPath } from "@com.mgmtp.a12.base/base-model-api";
import {
	type Activity,
	ActivityActions,
	ActivitySagas,
	ActivitySelectors,
	StoreSagas
} from "@com.mgmtp.a12.client/client-core";

import { RelationshipEngineActions } from "../../actions.js";
import { ModelSelectors } from "../../selectors/model.js";
import { SourceEntitySelectors } from "../../selectors/sourceEntity.js";
import { isDraftingDocRef } from "../../utils/linkIdAndDocRef.js";

export interface ReloadAndPropagateOptions {
	readonly groupPath?: ModelPath;
	readonly docRef?: string;
	/**
	 * Required when `groupPath` is set — the relationship model name for sub-document-graph loading.
	 * Used to dispatch `loadSubDocumentGraphs.started` via `LoadSubDocumentGraphHandler`.
	 */
	readonly relationshipName?: string;
}

/**
 * Shared helper for the reload → SCDM computation → source entity propagation pipeline.
 *
 * Reloads the given data holders, runs SCDM computation (conditionally), and propagates
 * source entities. Used by linkLifecycleSaga and dropdown sagas to avoid duplicating
 * the pipeline.
 */
export function* reloadAndPropagate(
	activityId: string,
	affectedLinksDataHolders: Activity.DataHolder[],
	options: ReloadAndPropagateOptions
): SagaGenerator<void> {
	const requestedDescriptors = affectedLinksDataHolders.map((dh) => dh.descriptor);
	// Only decides whether the lock is needed; the CDM branch re-reads this after the reload.
	const mayLoadSubtree = yield* select(ModelSelectors.isCdmActivity(activityId));

	if (requestedDescriptors.length > 0 || mayLoadSubtree) {
		const lockId = yield* call(ActivitySagas.acquireActivityLock, activityId, "dataSagas.relationshipReload", {
			key: "Loading data"
		});

		if (lockId === undefined) {
			return;
		}

		try {
			if (requestedDescriptors.length > 0) {
				yield* put(ActivityActions.loadData({ activityId, dataHolderDescriptors: requestedDescriptors }));

				// A failed load reports no data holders at all.
				const activityAlive = yield* call(waitWhileLocked, activityId, {
					reloaded: take(reloadCompletedFor(activityId, requestedDescriptors)),
					failed: take(loadFailedFor(activityId))
				});

				if (!activityAlive) {
					return;
				}
			}

			const isCdm = yield* select(ModelSelectors.isCdmActivity(activityId));

			if (isCdm) {
				yield* call(refreshComposedDocument, activityId, options);
			}
		} finally {
			yield* put(ActivityActions.unlock({ activityId, lockId }));
		}
	}

	const sourceEntityUpdates = yield* select(SourceEntitySelectors.updates(activityId));

	if (sourceEntityUpdates.length > 0) {
		yield* put(RelationshipEngineActions.Commands.setSourceEntities({ activityId, updates: sourceEntityUpdates }));
		yield* put(
			ActivityActions.loadData({
				activityId,
				dataHolderDescriptors: sourceEntityUpdates.map((u) => u.descriptor)
			})
		);
	}
}

/** Loads the changed subtree into the Document Graph, then recomputes the composed document from it. */
function* refreshComposedDocument(activityId: string, options: ReloadAndPropagateOptions): SagaGenerator<void> {
	const { groupPath, docRef, relationshipName } = options;
	const targetDocumentModel = (yield* select(ModelSelectors.rootDocumentModel(activityId)))?.documentModel.header.id;

	if (groupPath && relationshipName && docRef && !isDraftingDocRef(docRef) && targetDocumentModel) {
		yield* put(
			RelationshipEngineActions.Commands.loadSubDocumentGraphs.started({
				activityId,
				subtrees: [{ relationshipName, groupPath, docRef, targetDocumentModel }]
			})
		);

		const activityAlive = yield* call(waitWhileLocked, activityId, {
			settled: take(subtreeLoadSettledFor(activityId)),
			failed: take(loadFailedFor(activityId))
		});

		if (!activityAlive) {
			return;
		}
	}

	yield* put(RelationshipEngineActions.Events.scdmComputation.started({ activityId }));

	// A failed computation lets the pipeline continue with the previous composed document.
	yield* call(waitWhileLocked, activityId, {
		settled: take(scdmComputationSettledFor(activityId))
	});
}

/**
 * Waits for one of the given outcomes while the activity lock is held.
 * Returns `false` if the activity was closed in the meantime, so the caller stops.
 */
function* waitWhileLocked(
	activityId: string,
	outcomes: Record<string, SagaGenerator<unknown>>
): SagaGenerator<boolean> {
	const { gone } = yield* race({
		...outcomes,
		gone: call(StoreSagas.waitForStateChange, activityRemoved(activityId))
	});

	return gone === undefined;
}

/** Fires once the activity is no longer in the store, i.e. the user closed it. */
function activityRemoved(activityId: string): Parameters<typeof StoreSagas.waitForStateChange<true>>[0] {
	return function selectActivityRemoved(state) {
		const removed = ActivitySelectors.activityById(activityId)(state) === undefined;

		return { stateChanged: removed, returnValue: true };
	};
}

/** Matches only the `setDataHolders` of the data holders this reload requested. */
function reloadCompletedFor(
	activityId: string,
	requestedDescriptors: readonly Activity.DataHolderDescriptor[]
): (action: unknown) => boolean {
	return function matchesReloadCompletion(action: unknown): boolean {
		if (!RelationshipEngineActions.Commands.setDataHolders.match(action) || action.payload.activityId !== activityId) {
			return false;
		}

		return action.payload.dataHolders.some((updated) =>
			requestedDescriptors.some((descriptor) => deepEqual(descriptor, updated.descriptor))
		);
	};
}

/** Matches the load failure client-core reports instead of any `setDataHolders`. */
function loadFailedFor(activityId: string): (action: unknown) => boolean {
	return function matchesLoadFailure(action: unknown): boolean {
		return (
			ActivityActions.error.match(action) &&
			action.payload.activityId === activityId &&
			action.payload.operationType === "loading"
		);
	};
}

function subtreeLoadSettledFor(activityId: string): (action: unknown) => boolean {
	return function matchesSubtreeLoadOutcome(action: unknown): boolean {
		return (
			(RelationshipEngineActions.Commands.loadSubDocumentGraphs.done.match(action) ||
				RelationshipEngineActions.Commands.loadSubDocumentGraphs.failed.match(action)) &&
			action.payload?.params?.activityId === activityId
		);
	};
}

function scdmComputationSettledFor(activityId: string): (action: unknown) => boolean {
	return function matchesScdmComputationOutcome(action: unknown): boolean {
		return (
			(RelationshipEngineActions.Events.scdmComputation.done.match(action) ||
				RelationshipEngineActions.Events.scdmComputation.failed.match(action)) &&
			action.payload.params.activityId === activityId
		);
	};
}
