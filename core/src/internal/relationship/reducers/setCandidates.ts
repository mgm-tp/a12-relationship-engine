// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

import type { Activity } from "@com.mgmtp.a12.client/client-core";

import type { RelationshipActions } from "../actions.js";
import { PaginationUtils } from "../paginationUtils.js";
import type { Relationship } from "../relationship.js";

/** @internal */
export function handleSetCandidates(
	dataHolder: Activity.DataHolder<Relationship.CandidateInstance>,
	payload: RelationshipActions.Commands.SetCandidatesPayload
): Activity.DataHolder<Relationship.CandidateInstance> {
	const { candidates: payloadCandidates, activityId, instanceId, ...restPayload } = payload;
	const candidateInstance = dataHolder.data;

	if (!candidateInstance) {
		throw new Error(`dataholder with descriptor ${dataHolder.descriptor} has no data!`);
	}

	const { list: updatedCandidates, ...updatedPagination } = PaginationUtils.reducePaginationList(
		{ ...candidateInstance.candidatePagination, list: candidateInstance.candidates },
		{ ...restPayload, list: payloadCandidates }
	);

	const updatedCandidateInstance: Relationship.CandidateInstance = {
		...candidateInstance,
		candidateQuery: {
			...candidateInstance.candidateQuery,
			page: {
				...candidateInstance.candidateQuery.page,
				offset: undefined,
				limit: undefined
			}
		},
		candidatePagination: {
			...candidateInstance.candidatePagination,
			...updatedPagination
		},
		candidates: updatedCandidates
	};

	return {
		...dataHolder,
		data: updatedCandidateInstance,
		loadingState: "loaded",
		busy: false
	};
}
