// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

import type { Activity } from "@com.mgmtp.a12.client/client-core";

import type { RelationshipActions } from "../actions.js";
import type { Relationship } from "../relationship.js";

/** @internal */
export function handleSetCandidatePage(
	dataHolder: Activity.DataHolder<Relationship.CandidateInstance>,
	payload: RelationshipActions.Commands.SetPagePayload
): Activity.DataHolder<Relationship.CandidateInstance> {
	const { type, pageNumber, limit, offset } = payload;

	const candidateInstance = dataHolder.data;

	if (!candidateInstance) {
		throw new Error(`dataholder with descriptor ${dataHolder.descriptor} has no data!`);
	}

	if (type === "candidate") {
		const currentParams = candidateInstance.candidateQuery;

		const updatedCandidateInstance: Relationship.CandidateInstance = {
			...candidateInstance,
			candidateQuery: {
				...currentParams,
				page: {
					...currentParams.page,
					limit: limit ?? currentParams.page.limit,
					offset: offset ?? currentParams.page.offset
				}
			},
			candidatePagination: {
				...candidateInstance.candidatePagination,
				pageNumber: pageNumber ?? candidateInstance.candidatePagination.pageNumber
			}
		};

		return {
			...dataHolder,
			data: updatedCandidateInstance
		};
	} else {
		return dataHolder;
	}
}
