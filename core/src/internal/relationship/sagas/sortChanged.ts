// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */
import { all, put, call, select, takeEvery, type SagaGenerator } from "typed-redux-saga";

import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import { RelationshipActions } from "../actions.js";
import type { Relationship } from "../relationship.js";
import { RelationshipSelectors } from "../selectors.js";

import { loadData } from "./utils.js";

/** @internal */
export function* sortChangedSaga(): SagaGenerator<void> {
	yield* takeEvery(RelationshipActions.Events.sortChanged, handleSortChanged);
}

function* handleSortChanged({ payload }: Action<RelationshipActions.Events.SortChangedPayload>) {
	const { instanceId, activityId, type, sort } = payload;

	const candidateDataHolder = yield* select(RelationshipSelectors.candidateDataHolder(activityId, instanceId));

	if (candidateDataHolder?.data === undefined) {
		throw new Error(`No instance with id ${instanceId} found.`);
	}

	const commandPayload: RelationshipActions.Commands.SetSortPayload = {
		...payload,
		sort:
			sort !== undefined
				? updateSorting(sort.path, sort.order, candidateDataHolder.data.candidateQuery.sorts?.[0])
				: undefined
	};

	yield* all([
		put(RelationshipActions.Commands.setSort(commandPayload)),
		put(
			RelationshipActions.Commands.setPage({
				instanceId,
				activityId,
				type,
				pageNumber: 0
			})
		)
	]);
	yield* call(loadData, activityId, [instanceId], "candidate" as const);
}

function updateSorting(
	path: string,
	preferredOrder: "ASC" | "DESC" = "ASC",
	previousSorting: Relationship.SortClause | undefined
): Relationship.SortClause | undefined {
	// No sorting or different column is sorted
	if (previousSorting === undefined || previousSorting.path !== path) {
		return {
			path,
			order: preferredOrder
		};
	}

	// Same column is sorted
	if (previousSorting.order === preferredOrder) {
		return {
			path,
			order: preferredOrder === "ASC" ? "DESC" : "ASC"
		};
	} else {
		return undefined;
	}
}
