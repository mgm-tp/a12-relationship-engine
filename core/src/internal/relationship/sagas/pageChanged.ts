// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */
import { put, call, select, takeEvery, type SagaGenerator } from "typed-redux-saga";

import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import { RelationshipActions } from "../actions.js";
import { DROP_DOWN_SELECTION } from "../constants.js";
import { RelationshipSelectors } from "../selectors.js";

import { loadData, calculatePageClause } from "./utils.js";

/** @internal */
export function* pageChangedSaga(): SagaGenerator<void> {
	yield* takeEvery(RelationshipActions.Events.pageChanged, handlePageChanged);
}

function* handlePageChanged({ payload }: Action<RelationshipActions.Events.PageChangedPayload>) {
	const { activityId, instanceId, type } = payload;

	const componentName = yield* select(RelationshipSelectors.componentName, activityId, instanceId);
	const newLinksCount = type === "candidate" || componentName === DROP_DOWN_SELECTION ? 0 : undefined;
	const pageClause = yield* call(calculatePageClause, { ...payload, newLinksCount });

	yield* put(RelationshipActions.Commands.setPage({ ...payload, ...pageClause }));

	if (pageClause) {
		yield* call(loadData, activityId, [instanceId], type);
	}
}
