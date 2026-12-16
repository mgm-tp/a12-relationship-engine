// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com
/**
 * @packageDocumentation
 * @module relationship
 */

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import type { RelationshipActions } from "../actions.js";
import type { Relationship } from "../relationship.js";

/** @internal */
export function handleSetSort(
	dataHolder: Activity.DataHolder<Relationship.CandidateInstance>,
	action: Action<RelationshipActions.Commands.SetSortPayload>
): Activity.DataHolder<Relationship.CandidateInstance> {
	const { type, sort } = action.payload;

	const candidateInstance = dataHolder.data;

	if (!candidateInstance) {
		throw new Error(`dataholder with descriptor ${dataHolder.descriptor} has no data!`);
	}

	if (type === "candidate") {
		const updatedCandidateInstance: Relationship.CandidateInstance = {
			...candidateInstance,
			candidateQuery: {
				...candidateInstance.candidateQuery,
				sorts: sort ? [sort] : undefined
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
