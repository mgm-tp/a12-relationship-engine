// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { MiddlewareAPI } from "redux";
import { put, select } from "typed-redux-saga";
import type { SagaGenerator } from "typed-redux-saga";

import { RelationshipEngineActions } from "../actions.js";
import { ModelSelectors } from "../selectors/model.js";

/** @internal Dispatches SCDM computation for the given activity. No-op when the activity is not a CDM activity. */
export function dispatchScdmComputation(activityId: string, state: object, store: MiddlewareAPI): void {
	if (ModelSelectors.isCdmActivity(activityId)(state)) {
		store.dispatch(RelationshipEngineActions.Events.scdmComputation.started({ activityId }));
	}
}

/**
 * @internal Puts SCDM computation for the given activity.
 * No-op when the activity is not a CDM activity.
 * Saga-compatible version of {@link dispatchScdmComputation}.
 */
export function* runScdmComputation(activityId: string): SagaGenerator<void> {
	const isCdm = yield* select(ModelSelectors.isCdmActivity(activityId));

	if (isCdm) {
		yield* put(RelationshipEngineActions.Events.scdmComputation.started({ activityId }));
	}
}
