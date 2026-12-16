// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Middleware } from "redux";

import { OverviewEngineActions } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import { Events as OverviewEvents } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import { RelationshipEngineEvents } from "../../../models/index.js";
import { RelationshipEngineActions } from "../actions.js";
import { UiStateSelectors } from "../selectors/uiState.js";
import { Dialog } from "../state.js";

const EDIT_MODAL_SCOPE = "editModal" as const;

/**
 * @internal
 */
export const onOpenEditModalMiddleware: Middleware = (store) => (next) => (action) => {
	const result = next(action);

	if (
		!OverviewEngineActions.event.match(action) ||
		!OverviewEvents.onEventButtonClicked.match(action.payload.engineAction)
	) {
		return result;
	}

	const { activityId, engineAction, dataHolderDescriptor } = action.payload;

	if (!dataHolderDescriptor || engineAction.payload.event !== RelationshipEngineEvents.OPEN_EDIT_MODAL) {
		return result;
	}

	const instanceId = dataHolderDescriptor.instanceId;

	if (!instanceId) {
		return result;
	}

	const state = store.getState();

	// Check if there's already an Edit dialog open for this instance (toggle behavior)
	const currentDialog = UiStateSelectors.dialog(activityId)(state);

	if (Dialog.Edit.isAssignableFrom(currentDialog) && currentDialog.instanceId === instanceId) {
		// Toggle close — commit the checkpoint before nulling dialog state
		store.dispatch(
			RelationshipEngineActions.Commands.resolveChangelogCheckpoint({
				activityId,
				checkpointId: currentDialog.checkpointId,
				scope: EDIT_MODAL_SCOPE,
				outcome: "commit"
			})
		);
		store.dispatch(
			RelationshipEngineActions.Commands.setDialogState({
				activityId,
				state: null
			})
		);
	} else {
		// Open the edit dialog — push a checkpoint so changes can be rolled back on cancel
		const checkpointId = createCheckpointId();
		store.dispatch(
			RelationshipEngineActions.Commands.pushChangelogCheckpoint({
				activityId,
				checkpointId,
				scope: EDIT_MODAL_SCOPE,
				createdAt: Date.now()
			})
		);
		store.dispatch(
			RelationshipEngineActions.Commands.setDialogState({
				activityId,
				state: {
					type: Dialog.Type.EDIT,
					activityId,
					instanceId,
					checkpointId
				}
			})
		);
	}

	return result;
};

function createCheckpointId(): string {
	return `editModal-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
