// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Selector } from "@com.mgmtp.a12.client/client-core";
import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";

import { ParentLinkDescriptor } from "../../parentLinkDescriptor.js";
import { Changelog } from "../../state.js";
import { createSelector } from "../selector.js";

import { changelog } from "./changelog.js";
import { isRootDocumentChange } from "./effectiveChanges.js";

/**
 * Returns raw changelog entries excluding root document changes and inherited entries (except the ParentLinkDescriptor injection).
 * Use for the merge case where the full sequence of changes matters. Excludes the 2 internal-only
 * kinds (`CdmRootComputed`, `SubDocumentGraphAdded`).
 * @experimental
 */
export function mergeableChanges(activityId: string): Selector<readonly Changelog.Change[]> {
	return (state) => mergeableChangesReselect(state, activityId);
}

const mergeableChangesReselect = createSelector(
	[
		(state: object, activityId: string) => changelog(activityId)(state),
		(state: object, activityId: string) =>
			ActivitySelectors.activityPropById(activityId, (activity) => activity?.descriptor)(state)
	],
	(changelogEntry, activityDescriptor): readonly Changelog.Change[] => {
		if (!changelogEntry) {
			return [];
		}

		const parentLinkDescriptor = ParentLinkDescriptor.isAssignableFrom(activityDescriptor)
			? activityDescriptor
			: undefined;

		return changelogEntry.changes
			.filter(
				(change) =>
					!Changelog.CdmRootComputed.isInstance(change) &&
					!Changelog.SubDocumentGraphAdded.isInstance(change) &&
					(!Changelog.isInherited(change) || isParentLinkInjection(change, parentLinkDescriptor)) &&
					!isRootDocumentChange(change)
			)
			.map((change) => ({ ...change, inherited: undefined }));
	}
);

function isParentLinkInjection(
	change: Changelog.Change,
	parentLinkDescriptor: ParentLinkDescriptor | undefined
): boolean {
	return (
		Changelog.LinkAdded.isInstance(change) &&
		parentLinkDescriptor !== undefined &&
		change.linkRef.linkDescriptor.relationshipModel === parentLinkDescriptor.parentRelationshipName &&
		change.linkRef.linkDescriptor.entities.some(({ role, docRef }) => {
			return role === parentLinkDescriptor.parentRelationshipRole && docRef === parentLinkDescriptor.parentInstance;
		})
	);
}
