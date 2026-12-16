// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { SagaGenerator } from "typed-redux-saga";
import { put, call, select, takeEvery } from "typed-redux-saga";

import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import { RelationshipEngineActions } from "../actions.js";
import { RelationshipEngineDataHolder } from "../dataHolder.js";

import { reloadAndPropagate } from "./helpers/reloadAndPropagate.js";

export function* editModalLifecycleSaga(): SagaGenerator<void> {
	yield* takeEvery(RelationshipEngineActions.Events.editModalCancelled, handleEditModalCancelled);
	yield* takeEvery(RelationshipEngineActions.Events.editModalConfirmed, handleEditModalConfirmed);
}

function* handleEditModalCancelled(
	action: Action<RelationshipEngineActions.Events.EditModalCancelledPayload>
): SagaGenerator<void> {
	const { activityId, checkpointId } = action.payload;

	yield* put(
		RelationshipEngineActions.Commands.resolveChangelogCheckpoint({
			activityId,
			checkpointId,
			scope: "editModal",
			outcome: "rollback"
		})
	);

	const selectedItemsDHs = yield* select(
		ActivitySelectors.activityPropById(activityId, (activity) =>
			activity.dataHolders.filter(RelationshipEngineDataHolder.SelectedItemsDataHolder.isInstance)
		)
	);

	yield* call(reloadAndPropagate, activityId, selectedItemsDHs ?? [], {});

	yield* put(RelationshipEngineActions.Commands.setDialogState({ activityId, state: null }));
}

function* handleEditModalConfirmed(
	action: Action<RelationshipEngineActions.Events.EditModalConfirmedPayload>
): SagaGenerator<void> {
	const { activityId, checkpointId } = action.payload;

	yield* put(
		RelationshipEngineActions.Commands.resolveChangelogCheckpoint({
			activityId,
			checkpointId,
			scope: "editModal",
			outcome: "commit"
		})
	);

	yield* put(RelationshipEngineActions.Commands.setDialogState({ activityId, state: null }));
}
