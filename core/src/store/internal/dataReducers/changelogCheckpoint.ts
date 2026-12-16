// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { Model, type Activity, isActivityActionWithModelsInScenePayload } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import type { RelationshipEngineActions } from "../actions.js";
import { RelationshipEngineDataHolder } from "../dataHolder.js";
import { applyChange } from "../documentGraph/applyChange.js";
import { Changelog } from "../state.js";
import { computeDirtyFromChanges } from "../utils/computeDirtyFromChanges.js";
import { toCdd } from "../utils/toCdd.js";

export function handlePushChangelogCheckpoint(
	dataHolders: Activity.DataHolder[],
	action: Action<RelationshipEngineActions.Commands.PushChangelogCheckpointPayload>
): Activity.DataHolder[] {
	const changelogHolder = dataHolders.find(RelationshipEngineDataHolder.ChangelogDataHolder.isInstance);

	if (!changelogHolder) {
		return dataHolders;
	}

	const checkpoint: Changelog.Checkpoint = {
		id: action.payload.checkpointId,
		scope: action.payload.scope,
		changeCount: changelogHolder.data.changes.length,
		createdAt: action.payload.createdAt
	};

	return dataHolders.map((dataHolder) => {
		if (!RelationshipEngineDataHolder.ChangelogDataHolder.isInstance(dataHolder)) {
			return dataHolder;
		}

		return {
			...dataHolder,
			data: {
				...dataHolder.data,
				checkpoints: [...dataHolder.data.checkpoints, checkpoint]
			}
		};
	});
}

/**
 * Synchronously resolves a changelog checkpoint (commit or rollback).
 *
 * - **commit**: pops the last matching checkpoint; no document graph changes.
 * - **rollback**: trims changes back to the checkpoint count via `retainChangesAcrossTrim`
 *   (see its docs for trim-immunity), rebuilds the DocumentGraph by replaying that sequence,
 *   and computes CDD if a CDM model is found.
 */
export function handleResolveChangelogCheckpoint(
	dataHolders: Activity.DataHolder[],
	action: Action<RelationshipEngineActions.Commands.ResolveChangelogCheckpointPayload>,
	defaultDataHolder?: Activity.DataHolder
): Activity.DataHolder[] {
	const { checkpointId, scope, outcome } = action.payload;

	const changelogDH = dataHolders.find(RelationshipEngineDataHolder.ChangelogDataHolder.isInstance);

	if (!changelogDH) {
		return dataHolders;
	}

	const checkpoints = changelogDH.data.checkpoints;
	const checkpoint = checkpoints[checkpoints.length - 1];

	if (
		checkpoints.length === 0 ||
		checkpoint.scope !== scope ||
		(checkpointId !== undefined && checkpoint.id !== checkpointId)
	) {
		return dataHolders;
	}

	const updatedCheckpoints = checkpoints.slice(0, -1) as Changelog.Checkpoint[];

	if (outcome === "commit") {
		return dataHolders.map((dataHolder) => {
			if (!RelationshipEngineDataHolder.ChangelogDataHolder.isInstance(dataHolder)) {
				return dataHolder;
			}

			return { ...dataHolder, data: { ...dataHolder.data, checkpoints: updatedCheckpoints } };
		});
	}

	// Rollback — need modelsInScene to replay changes through applyChange
	if (!isActivityActionWithModelsInScenePayload(action.payload)) {
		return dataHolders;
	}

	const { modelsInScene, modelGraph } = action.payload;

	const documentGraphDH = dataHolders.find(RelationshipEngineDataHolder.DocumentGraphDataHolder.isInstance);

	if (!documentGraphDH) {
		return dataHolders;
	}

	const retainedChanges = retainChangesAcrossTrim(changelogDH.data.changes, checkpoint.changeCount);
	const initialDG = documentGraphDH.slices.initialDocumentGraph ?? documentGraphDH.data;
	const finalDG = retainedChanges.reduce((dg, change) => applyChange(dg, change, modelsInScene, modelGraph), initialDG);

	const updatedChangelogData: Changelog = {
		...changelogDH.data,
		changes: retainedChanges,
		checkpoints: updatedCheckpoints
	};

	const hasRemainingChanges = computeDirtyFromChanges(retainedChanges);

	const cdmName = documentGraphDH.slices.cdmName;
	const cdmModelRef = modelsInScene.find((r) => r.loadingState === "loaded" && r.model.header.id === cdmName);
	const rootDocRef = defaultDataHolder?.descriptor.instance;

	if (cdmModelRef?.loadingState !== "loaded" || !Model.isDocumentModel(cdmModelRef.model) || !rootDocRef) {
		return dataHolders.map((dataHolder) => {
			if (RelationshipEngineDataHolder.ChangelogDataHolder.isInstance(dataHolder)) {
				return { ...dataHolder, data: updatedChangelogData, dirty: hasRemainingChanges };
			}

			if (RelationshipEngineDataHolder.DocumentGraphDataHolder.isInstance(dataHolder)) {
				return { ...dataHolder, data: finalDG, dirty: hasRemainingChanges };
			}

			return dataHolder;
		});
	}

	const cdd = toCdd(finalDG, rootDocRef, cdmModelRef.model.content.modelRoot);

	return dataHolders.map((dataHolder) => {
		if (RelationshipEngineDataHolder.ChangelogDataHolder.isInstance(dataHolder)) {
			return { ...dataHolder, data: updatedChangelogData, dirty: hasRemainingChanges };
		}

		if (RelationshipEngineDataHolder.DocumentGraphDataHolder.isInstance(dataHolder)) {
			return { ...dataHolder, data: finalDG, dirty: hasRemainingChanges };
		}

		if (dataHolder === defaultDataHolder) {
			return { ...dataHolder, dirty: hasRemainingChanges, data: { ...dataHolder.data, document: cdd } };
		}

		return dataHolder;
	});
}

/**
 * Trims `changes` back to `changeCount`, then re-appends any `subDocumentGraphAdded` fragments
 * that sat above the boundary — they're additive server caches, not user changes, so trimming
 * them would silently drop loaded subtrees. See `internal-changelog-document-graph.adoc`
 * §Checkpoints for the full trim-immunity rationale and its residual-exposure caveat.
 */
function retainChangesAcrossTrim(changes: readonly Changelog.Change[], changeCount: number): Changelog.Change[] {
	const trimmedChanges = changes.slice(0, changeCount);
	const trimmedAwayFragments = changes.slice(changeCount).filter(Changelog.SubDocumentGraphAdded.isInstance);

	return [...trimmedChanges, ...trimmedAwayFragments];
}
