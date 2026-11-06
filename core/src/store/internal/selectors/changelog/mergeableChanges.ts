/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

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
					(!isInherited(change) || isParentLinkInjection(change, parentLinkDescriptor)) &&
					!isRootDocumentChange(change)
			)
			.map((change) => ({ ...change, inherited: undefined }));
	}
);

/** Whether the change carries `inherited: true`. Only the 5 safe kinds have this optional field. */
function isInherited(change: Changelog.Change): boolean {
	if (
		Changelog.LinkAdded.isInstance(change) ||
		Changelog.LinkDeleted.isInstance(change) ||
		Changelog.LinkDocChanged.isInstance(change) ||
		Changelog.DocAdded.isInstance(change) ||
		Changelog.DocChanged.isInstance(change)
	) {
		return change.inherited === true;
	}

	return false;
}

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
