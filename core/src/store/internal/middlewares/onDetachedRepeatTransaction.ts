// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Middleware } from "redux";

import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import { Commands } from "@com.mgmtp.a12.formengine/formengine-core";
import { FormEngineActions } from "@com.mgmtp.a12.formengine/formengine-core";

import { RelationshipEngineActions } from "../actions.js";
import { RelationshipEngineDataHolder } from "../dataHolder.js";
import { ChangelogSelectors } from "../selectors/changelog.js";
import { dispatchScdmComputation } from "../utils/scdmComputation.js";

const DETACHED_REPEAT_SCOPE = "detachedRepeat" as const;

export const onDetachedRepeatTransactionMiddleware: Middleware = (store) => (next) => (action) => {
	const result = next(action);

	if (!FormEngineActions.command.match(action)) {
		return result;
	}

	const { activityId, engineEvent } = action.payload;
	const state = store.getState();
	const hasChangelog = Boolean(ChangelogSelectors.changelog(activityId)(state));

	if (!hasChangelog) {
		return result;
	}

	if (Commands.pushBackup.match(engineEvent)) {
		store.dispatch(
			RelationshipEngineActions.Commands.pushChangelogCheckpoint({
				activityId,
				checkpointId: createCheckpointId(),
				scope: DETACHED_REPEAT_SCOPE,
				createdAt: Date.now()
			})
		);

		return result;
	}

	if (Commands.dropBackup.match(engineEvent)) {
		const outcome = engineEvent.payload.trigger === "cancel" ? "rollback" : "commit";

		const pendingDataHolders = ActivitySelectors.activityPropById(activityId, (activity) =>
			activity.dataHolders
				.filter(RelationshipEngineDataHolder.SelectedItemsDataHolder.isInstance)
				.filter((dh) => !!dh.slices.activeDetachedRepeatRow)
		)(state);

		if (outcome === "commit" && pendingDataHolders && pendingDataHolders.length > 0) {
			dispatchScdmComputation(activityId, state, store);
		}

		for (const dataHolder of pendingDataHolders ?? []) {
			store.dispatch(
				RelationshipEngineActions.Commands.clearActiveDetachedRepeatRow({
					activityId,
					instanceId: dataHolder.descriptor.instanceId
				})
			);
		}

		store.dispatch(
			RelationshipEngineActions.Commands.resolveChangelogCheckpoint({
				activityId,
				scope: DETACHED_REPEAT_SCOPE,
				outcome
			})
		);
	}

	return result;
};

function createCheckpointId(): string {
	return `detached-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
