// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { put, call, select, type SagaGenerator } from "typed-redux-saga";

import type { DataProvider } from "@com.mgmtp.a12.client/client-core";
import { ActivityActions, ActivitySelectors } from "@com.mgmtp.a12.client/client-core";

import { RelationshipEngineActions } from "../../../../store/index.js";
import { SourceEntitySelectors, type SourceEntityUpdate } from "../../../../store/index.js";

export interface FinalizeOptions {
	parentActivityId?: string;
	instance?: string;
}

export function* finalizeSave(
	params: DataProvider.SaveConfig,
	activityId: string,
	options?: FinalizeOptions
): SagaGenerator<void> {
	const parentActivityId = options?.parentActivityId;
	const activityDescriptor = yield* select(ActivitySelectors.activityPropById(activityId, (a) => a.descriptor));

	const instance = options?.instance ?? activityDescriptor?.instance;

	if (!instance) {
		throw new Error(`Cannot identify "instance" from activity "${activityId}" during save`);
	}

	yield* put(params.details.saving.done({ instance }));
	yield* put(ActivityActions.setDirty({ activityId, dirty: false }));

	if (params.details.updateActivityData) {
		yield* put(RelationshipEngineActions.Commands.seedChangelog({ activityId, changes: [] }));

		// After save, the activity descriptor might have a new instance docRef,
		// Propagate the saved instance to all affected source entities before reloading.
		yield* call(propagateSourceEntities, activityId, instance);
		yield* put(ActivityActions.reloadData({ activityId }));
	}

	if (parentActivityId) {
		yield* put(ActivityActions.reloadData({ activityId: parentActivityId }));
	}
}

function* propagateSourceEntities(activityId: string, updatedDocRef: string): SagaGenerator<SourceEntityUpdate[]> {
	const updates = yield* select(SourceEntitySelectors.updates(activityId, { overrideDocRef: updatedDocRef }));

	if (updates.length === 0) {
		return updates;
	}

	yield* put(RelationshipEngineActions.Commands.setSourceEntities({ activityId, updates }));

	return updates;
}
