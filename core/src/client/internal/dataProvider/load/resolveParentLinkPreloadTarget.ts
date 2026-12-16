// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Activity } from "@com.mgmtp.a12.client/client-core";

import { ParentLinkDescriptor } from "../../../../store/index.js";
import type { RelationshipEngineDataHolder } from "../../../../store/index.js";

/**
 * Resolved lookup key for a dropdown holder identified as the activity's parent-link preload source:
 * `sourceDocRef` (the resolved parent document), `relationshipName` and `targetRole` (identifying the
 * matched relationship link). Element order matches `ChangelogSelectors.lifecycleStatesByDoc`'s parameter
 * order, so the value can be spread at the call site.
 * @internal
 */
export type ParentLinkPreloadTarget = readonly [sourceDocRef: string, relationshipName: string, targetRole: string];

/**
 * Decides whether `slices` belongs to the parent-link preload dropdown declared by `activityDescriptor`,
 * and resolves its source docRef. Returns `undefined` when the descriptor doesn't match this dropdown's
 * relationship/role, or when the source is unresolved.
 * @internal
 */
export function resolveParentLinkPreloadTarget(
	activityDescriptor: Activity.Descriptor | undefined,
	slices: RelationshipEngineDataHolder.DropdownSelectionDataHolder.Slices
): ParentLinkPreloadTarget | undefined {
	const { relationshipName, targetRole } = slices.uiConfiguration;

	const isParentLinkDropdown =
		ParentLinkDescriptor.isAssignableFrom(activityDescriptor) &&
		activityDescriptor.parentRelationshipName === relationshipName &&
		activityDescriptor.parentRelationshipRole === targetRole;

	if (!isParentLinkDropdown) {
		return undefined;
	}

	const sourceDocRef = slices.sourceEntity.docRef || undefined;

	// An unresolved source must not widen the preload query activity-wide (see ChangelogSelectors.lifecycleStatesByDoc).
	if (!sourceDocRef) {
		return undefined;
	}

	return [sourceDocRef, relationshipName, targetRole];
}
