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
export function handleDeleteLink(
	dataHolder: Activity.DataHolder<Relationship.Mutation[]>,
	action: Action<RelationshipActions.Commands.DeleteLinkPayload>
): Activity.DataHolder<Relationship.Mutation[]> {
	const { link } = action.payload;

	const mutations = dataHolder.data ?? [];
	const mutationExists = mutations.some(linkMutationExists(link));

	const updatedMutations = mutationExists
		? mutations.map(applyChange(link))
		: [
				...mutations,
				{
					link,
					mutationState: "removed" as const,
					relinked: false,
					modified: false
				}
			];

	return {
		...dataHolder,
		data: updatedMutations,
		dirty: true
	};
}

function linkMutationExists(link: Relationship.LinkWithDocument): (mutation: Relationship.Mutation) => boolean {
	return (mutation) =>
		mutation.link.linkRef.id === link.linkRef.id &&
		(mutation.mutationState === "added" || mutation.mutationState === "existing");
}

function applyChange(link: Relationship.LinkWithDocument): (mutation: Relationship.Mutation) => Relationship.Mutation {
	return (mutation) =>
		linkMutationExists(link)(mutation)
			? {
					...mutation,
					mutationState: mutation.mutationState === "existing" ? "removed" : "withdrawn",
					relinked: false
				}
			: mutation;
}
