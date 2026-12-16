// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */
import { put, call, select, takeEvery, type SagaGenerator } from "typed-redux-saga";

import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import { assertObject } from "../../shared/assertion.js";
import { RelationshipActions } from "../actions.js";
import { RelationshipSelectors } from "../selectors.js";

import { loadData, calculatePageClause } from "./utils.js";

export function* pageExpandedSaga(): SagaGenerator<void> {
	yield* takeEvery(RelationshipActions.Events.pageExpanded, handlePageExpanded);
}

function* handlePageExpanded({ payload }: Action<RelationshipActions.Events.PageExpandedPayload>) {
	const { instanceId, activityId } = payload;

	const dataHolder = yield* select(RelationshipSelectors.candidateDataHolder(activityId, instanceId));
	assertObject(dataHolder?.data);

	const currentPageNumber = dataHolder.data.candidatePagination.pageNumber;

	const pageClause = yield* call(calculatePageClause, {
		activityId,
		instanceId,
		type: "candidate" as const,
		pageNumber: currentPageNumber + 1
	});

	const nextPageNumber = currentPageNumber + Number(Boolean(pageClause));
	yield* put(
		RelationshipActions.Commands.setPage({
			...payload,
			...pageClause,
			pageNumber: nextPageNumber
		})
	);

	if (pageClause) {
		yield* call(loadData, activityId, [instanceId], "candidate" as const);
	}
}
