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
export function handleRelinkLink(
	dataHolder: Activity.DataHolder<Relationship.Mutation[]>,
	action: Action<RelationshipActions.Commands.RelinkPayload>
): Activity.DataHolder<Relationship.Mutation[]> {
	const { link } = action.payload;

	const mutations = dataHolder.data || [];

	const removedOrWithdrawnLinkMutations = mutations.filter(
		(mutation) =>
			mutation.link.linkRef.id === link.linkRef.id &&
			(mutation.mutationState === "withdrawn" || mutation.mutationState === "removed")
	);

	if (removedOrWithdrawnLinkMutations.length === 0) {
		return dataHolder;
	}

	const updatedMutations: Relationship.Mutation[] = [
		...mutations.filter((mutation) => !removedOrWithdrawnLinkMutations.some((m) => m === mutation)),
		{
			link: link,
			mutationState: removedOrWithdrawnLinkMutations[0].mutationState === "withdrawn" ? "added" : "existing",
			relinked: true,
			modified: false
		}
	];

	return {
		...dataHolder,
		data: updatedMutations,
		dirty: true
	};
}
