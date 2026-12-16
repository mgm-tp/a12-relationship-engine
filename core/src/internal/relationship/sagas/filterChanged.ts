// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */
import { put, call, takeEvery, type SagaGenerator } from "typed-redux-saga";

import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import { RelationshipActions } from "../actions.js";

import { loadData } from "./utils.js";

/** @internal */
export function* filterChangedSaga(): SagaGenerator<void> {
	yield* takeEvery(RelationshipActions.Events.filterChanged, handleFilterChanged);
}

function* handleFilterChanged(action: Action<RelationshipActions.Events.FilterChangedPayload>) {
	const { activityId, type, instanceId, fieldFilters, fulltext } = action.payload;

	yield* put(
		RelationshipActions.Commands.setFilter({
			activityId,
			instanceId,
			type,
			filter: {
				fulltext: fulltext,
				filters: fieldFilters
			}
		})
	);
	yield* put(
		RelationshipActions.Commands.setPage({
			activityId,
			type,
			instanceId,
			pageNumber: 0
		})
	);
	yield* call(loadData, activityId, [instanceId], type);
}
