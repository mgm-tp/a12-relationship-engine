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
