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

let addedLinkIndex = 0;

/** @internal */
export function handleAddLink(
	dataHolder: Activity.DataHolder<Relationship.Mutation[]>,
	action: Action<RelationshipActions.Commands.AddLinkPayload>
): Activity.DataHolder<Relationship.Mutation[]> {
	const { candidate } = action.payload;

	const updatedMutations: Relationship.Mutation[] = [
		...(dataHolder.data || []),
		{
			link: {
				document: candidate.document,
				linkRef: {
					id: "ADDED_LINK_" + ++addedLinkIndex,
					linkDescriptor: candidate.linkRef.linkDescriptor
				}
			},
			mutationState: "added",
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
