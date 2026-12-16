// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */
import { call, takeLatest, type SagaGenerator } from "typed-redux-saga";

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import { assertObject } from "../../shared/assertion.js";
import { RelationshipActions } from "../actions.js";
import { TABLE_LIST, DUAL_PANE_SELECTION } from "../constants.js";
import { clearLegacyRelationshipServerErrors } from "../platform/relationshipDataProvider/server/clearLegacyRelationshipServerErrors.js";
import type { Relationship } from "../relationship.js";

import { calculatePageClause, synchronizeRelevantDataHolders } from "./utils.js";

/** @internal */
export function* addLinkDoneSaga(): SagaGenerator<void> {
	yield* takeLatest(RelationshipActions.Commands.addLink, handleAddLinkDone);
}

/**
 * This handler is needed for the situation:
 * When we jumped from the first to the third page of DualPane/TableList (so the second one does not loaded yet),
 * we added new link, then the link will be prepended to the list.
 * So we need to fetch the last link from the second page of DualPane/TableList.
 *
 * Initial state:
 * L0 |   | L6
 * L1 |   | L7
 * L2 |   | L8
 *          ^ we are in the 3rd page
 *
 * Add link X:
 * X  | L2 | L5   <-- we need to fetch this L5.
 * L0 |    | L6
 * L1 |    | L7
 *
 */
function* handleAddLinkDone({ payload }: Action<RelationshipActions.Commands.AddLinkPayload>) {
	const { activityId, instanceId, candidate } = payload;

	yield* call(clearLegacyRelationshipServerErrors, activityId, candidate.linkRef.linkDescriptor.relationshipModel);

	yield* call(
		synchronizeRelevantDataHolders,
		activityId,
		instanceId,
		[DUAL_PANE_SELECTION, TABLE_LIST],
		getSetPagePayload
	);
}

function* getSetPagePayload(
	activityId: string,
	dataHolder: Activity.DataHolder<Relationship.LinkInstance>
): SagaGenerator<RelationshipActions.Commands.SetPagePayload | undefined> {
	assertObject(dataHolder?.data);
	const instanceId = dataHolder.descriptor.instanceId as string;
	const overridePayload = { activityId, instanceId };

	const pageClause = yield* call(calculatePageClause, {
		...overridePayload,
		type: "link" as const
	});

	if (pageClause) {
		return {
			...overridePayload,
			...pageClause,
			type: "link",
			pageNumber: dataHolder.data.linkPagination.pageNumber
		};
	}

	return undefined;
}
