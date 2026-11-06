/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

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
