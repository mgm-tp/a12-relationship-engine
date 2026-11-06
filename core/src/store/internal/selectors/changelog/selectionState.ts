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
import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { Changelog } from "../../state.js";
import { ModelSelectors } from "../model.js";
import { createSelector } from "../selector.js";

import { changelog } from "./changelog.js";
import { lifecycleStatesByDoc } from "./lifecycle.js";

/**
 * Aggregated counts of link lifecycle states for rendering indicator badges.
 * @internal
 */
export interface LinkIndicatorCounts {
	readonly addedCount: number;
	readonly removedAndWithdrawnCount: number;
}

/**
 * Details of a single effectively added link entry.
 * @internal
 */
export interface AddedLinkDetail {
	readonly linkId: string;
	readonly linkRef: Relationship.LinkRef;
	readonly linkDocument: object | undefined;
}

/**
 * Returns added target docRefs, or `[]` when the overview is in exclude mode.
 * @internal
 */
export function selectingDocs(
	activityId: string,
	sourceDocRef: string | undefined,
	relationshipName: string,
	targetRole: string
): Selector<string[] | undefined> {
	return (state) => selectingDocsReselect(state, activityId, relationshipName, sourceDocRef, targetRole);
}

const selectingDocsReselect = createSelector(
	[
		(state: object, activityId: string, relationshipName: string) =>
			ModelSelectors.isExcludeMode(activityId, relationshipName)(state),
		(
			state: object,
			activityId: string,
			relationshipName: string,
			sourceDocRef: string | undefined,
			targetRole: string
		) => lifecycleStatesByDoc(activityId, sourceDocRef, relationshipName, targetRole)(state)
	],
	(isExclude, lifecycle): string[] | undefined => {
		if (isExclude) {
			return [];
		}

		return lifecycle.added.slice();
	}
);

/**
 * Derives aggregated counts of added and removed/withdrawn link targets for indicator badges.
 * @internal
 */
export function indicatorCounts(
	activityId: string,
	sourceDocRef: string | undefined,
	relationshipName: string,
	targetRole: string
): Selector<LinkIndicatorCounts> {
	return (state) => indicatorCountsReselect(state, activityId, relationshipName, sourceDocRef, targetRole);
}

const indicatorCountsReselect = createSelector(
	[
		(
			state: object,
			activityId: string,
			relationshipName: string,
			sourceDocRef: string | undefined,
			targetRole: string
		) => lifecycleStatesByDoc(activityId, sourceDocRef, relationshipName, targetRole)(state)
	],
	(lifecycle): LinkIndicatorCounts => ({
		addedCount: lifecycle.added.length,
		removedAndWithdrawnCount: lifecycle.removed.length + lifecycle.withdrawn.length
	})
);

/**
 * Returns the set of pending added target docRefs for the given relationship and params.
 * @internal
 */
export function pendingAdded(
	activityId: string,
	sourceDocRef: string | undefined,
	relationshipName: string,
	targetRole: string
): Selector<readonly string[]> {
	return (state) => pendingAddedReselect(state, activityId, relationshipName, sourceDocRef, targetRole);
}

const pendingAddedReselect = createSelector(
	[
		(
			state: object,
			activityId: string,
			relationshipName: string,
			sourceDocRef: string | undefined,
			targetRole: string
		) => lifecycleStatesByDoc(activityId, sourceDocRef, relationshipName, targetRole)(state)
	],
	(lifecycle) => lifecycle.added
);

/**
 * Returns details (linkId, linkRef, linkDocument) for all net-added links matching the given relationship model,
 * optionally filtered by source docRef and/or target role. Same `sourceDocRef` widening contract as
 * `lifecycleStatesByDoc` — omit only for intentional activity-wide matching.
 * @internal
 */
export function addedLinks(
	activityId: string,
	sourceDocRef: string | undefined,
	relationshipName: string,
	targetRole: string
): Selector<AddedLinkDetail[]> {
	return (state) => addedLinksReselect(state, activityId, relationshipName, sourceDocRef, targetRole);
}

const addedLinksReselect = createSelector(
	[
		(state: object, activityId: string) => changelog(activityId)(state),
		(_state: object, _activityId: string, relationshipModel: string) => relationshipModel,
		(_state: object, _activityId: string, _relationshipModel: string, sourceDocRef: string | undefined) => sourceDocRef,
		(
			_state: object,
			_activityId: string,
			_relationshipModel: string,
			_sourceDocRef: string | undefined,
			targetRole: string
		) => targetRole
	],
	(changelogEntry, relationshipModel, sourceDocRef, targetRole): AddedLinkDetail[] => {
		if (!changelogEntry) {
			return [];
		}

		const addedById = new Map<string, Changelog.LinkAdded>();

		for (const change of changelogEntry.changes) {
			if (!Changelog.LinkAdded.isInstance(change) && !Changelog.LinkDeleted.isInstance(change)) {
				continue;
			}

			if (change.linkRef.linkDescriptor.relationshipModel !== relationshipModel) {
				continue;
			}

			if (!matchesSourceAndRole(change.linkRef.linkDescriptor.entities, sourceDocRef, targetRole)) {
				continue;
			}

			if (Changelog.LinkAdded.isInstance(change)) {
				addedById.set(change.linkId, change);
			} else {
				addedById.delete(change.linkId);
			}
		}

		return Array.from(addedById.values()).map(toAddedLinkDetail);
	}
);

/** Filters a link's entities by the caller's optional source docRef and target role, analogous to `resolveTargetDocRef`. */
function matchesSourceAndRole(
	entities: Relationship.LinkDescriptor["entities"],
	sourceDocRef: string | undefined,
	targetRole: string
): boolean {
	if (sourceDocRef && !entities.some((e) => e.docRef === sourceDocRef)) {
		return false;
	}

	return !targetRole || entities.some((e) => e.role === targetRole);
}

function toAddedLinkDetail(change: Changelog.LinkAdded): AddedLinkDetail {
	return {
		linkId: change.linkId,
		linkRef: change.linkRef,
		linkDocument: change.linkDocument
	};
}

/**
 * For single-selection relationships, returns the effective target docRef considering pending changelog changes.
 * @internal
 */
export function selectedTarget(
	activityId: string,
	sourceDocRef: string | undefined,
	relationshipName: string,
	targetRole: string,
	persistedTargetDocRef: string | undefined
): Selector<string | undefined> {
	return (state) =>
		selectedTargetReselect(state, activityId, relationshipName, sourceDocRef, targetRole, persistedTargetDocRef);
}

const selectedTargetReselect = createSelector(
	[
		(
			state: object,
			activityId: string,
			relationshipName: string,
			sourceDocRef: string | undefined,
			targetRole: string
		) => lifecycleStatesByDoc(activityId, sourceDocRef, relationshipName, targetRole)(state),
		(
			_state: object,
			_activityId: string,
			_relationshipName: string,
			_sourceDocRef: string | undefined,
			_targetRole: string,
			persistedTargetDocRef: string | undefined
		) => persistedTargetDocRef
	],
	(lifecycle, persistedTargetDocRef): string | undefined => {
		if (lifecycle.added.length > 0) {
			return lifecycle.added[lifecycle.added.length - 1];
		}

		if (
			persistedTargetDocRef &&
			(lifecycle.removed.includes(persistedTargetDocRef) || lifecycle.withdrawn.includes(persistedTargetDocRef))
		) {
			return undefined;
		}

		return persistedTargetDocRef;
	}
);
