// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Selector } from "@com.mgmtp.a12.client/client-core";
import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { Changelog } from "../../state.js";
import { matchesDistinctParticipants } from "../../utils/linkParticipantPredicate.js";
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

			if (
				!matchesDistinctParticipants(
					change.linkRef.linkDescriptor.entities,
					sourceDocRef ? (e) => e.docRef === sourceDocRef : undefined,
					(e) => e.role === targetRole
				)
			) {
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
