// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */
import { type SagaIterator } from "redux-saga";
import { all, call, put, type SagaGenerator, select } from "typed-redux-saga";

import { type Activity, ActivityActions, ActivitySelectors } from "@com.mgmtp.a12.client/client-core";

import { RelationshipActions } from "../actions.js";
import { PaginationUtils } from "../paginationUtils.js";
import { Relationship } from "../relationship.js";
import { RelationshipSelectors } from "../selectors.js";
import { AdapterLinkSelectors } from "../ui/components/adapter/adapterLinkSelectors.js";

/**
 * @internal
 *
 * Fetch necessary links from all relevant link data holders if needed.
 * It is useful for adding/deleting link action.
 *
 * @param activityId - the id of activity
 * @param triggerInstanceId - the id of relationship instance where the action comes
 * @param relevantComponentNames - the list of component names need to be fetched
 * @param pageClauseGetter - the callback for each data holder to know whether that data holder
 * need to be fetched or not.
 */
export function* synchronizeRelevantDataHolders(
	activityId: string,
	triggerInstanceId: string,
	relevantComponentNames: string[],
	pageClauseGetter: (
		activityId: string,
		dataHolder: Activity.DataHolder<Relationship.LinkInstance>
	) => SagaGenerator<RelationshipActions.Commands.SetPagePayload | undefined>
): SagaGenerator<void> {
	const relevantLinkDataHolders = yield* select(
		RelationshipSelectors.relevantLinkDataHolders,
		activityId,
		triggerInstanceId,
		relevantComponentNames
	);

	const setPagePayloads: RelationshipActions.Commands.SetPagePayload[] = [];

	for (const dataHolder of relevantLinkDataHolders) {
		const setPagePayload = yield* call(pageClauseGetter, activityId, dataHolder);
		if (setPagePayload) {
			setPagePayloads.push(setPagePayload);
		}
	}

	yield* all(setPagePayloads.map((payload) => put(RelationshipActions.Commands.setPage(payload))));

	const instanceIds = setPagePayloads.map(({ instanceId }) => instanceId);
	if (instanceIds.length) {
		yield* call(loadData, activityId, instanceIds, "link" as const);
	}
}

/** @internal */
export function* calculatePageClause(params: {
	activityId: string;
	instanceId: string;
	type: "candidate" | "link";
	pageNumber?: number;
	newLinksCount?: number;
	fullCount?: number;
}): SagaIterator<Required<Relationship.PageClause> | undefined> {
	const { activityId, instanceId, type } = params;

	let pagination: Relationship.Pagination | undefined;
	if (type === "candidate") {
		pagination = (yield* select(RelationshipSelectors.candidateDataHolder(activityId, instanceId)))?.data
			?.candidatePagination;
	} else if (type === "link") {
		pagination = (yield* select((state) => RelationshipSelectors.linkDataHolder(state, activityId, instanceId)))?.data
			?.linkPagination;
	} else {
		throw new Error(`Unknown type: ${type}`);
	}

	if (!pagination) {
		throw new Error("Pagination should not be undefined");
	}

	const newLinksCount =
		params.newLinksCount ?? (yield* select(AdapterLinkSelectors.mutatedLinksCount, activityId, instanceId, "added"));

	const fullCount = params?.fullCount ?? pagination.fullCount;
	const pageNumber = params?.pageNumber ?? pagination.pageNumber;

	return PaginationUtils.getQuery({ ...pagination, newLinksCount, fullCount, pageNumber }, pageNumber);
}

/** @internal */
export function* loadData(activityId: string, instanceIds: string[], type: "candidate" | "link"): SagaIterator<void> {
	const activity = yield* select(ActivitySelectors.activityById(activityId));

	const isTypedDH =
		type === "candidate" ? Relationship.CandidateDataHolder.isInstanceById : Relationship.LinkDataHolder.isInstanceById;

	const dataHolderDescriptors =
		activity?.dataHolders
			?.filter((dataHolder) => instanceIds.some((instanceId) => isTypedDH(instanceId)(dataHolder)))
			.map((dataHolder) => dataHolder.descriptor) ?? [];

	if (dataHolderDescriptors.length) {
		yield* put(ActivityActions.loadData({ activityId, dataHolderDescriptors }));
	}
}
