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
export function handleRestoreLink(
	dataHolder: Activity.DataHolder<Relationship.Mutation[]>,
	action: Action<RelationshipActions.Commands.RestoreLinkPayload>
): Activity.DataHolder<Relationship.Mutation[]> {
	const { link } = action.payload;

	const mutations = dataHolder.data || [];

	const updatedMutations = mutations.map<Relationship.Mutation>((mutation) => {
		if (
			mutation.link.linkRef.id === link.linkRef.id &&
			(mutation.mutationState === "withdrawn" || mutation.mutationState === "removed")
		) {
			return {
				...mutation,
				mutationState: mutation.mutationState === "withdrawn" ? "added" : "existing",
				modified: false
			};
		} else {
			return mutation;
		}
	});

	return {
		...dataHolder,
		data: updatedMutations,
		dirty: true
	};
}
