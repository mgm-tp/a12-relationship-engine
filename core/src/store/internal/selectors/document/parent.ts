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

import type { DocumentGraph } from "../../state.js";
import { DocumentGraphSelectors } from "../documentGraph.js";
import { isReachableFromRoot } from "../documentGraph/reachability.js";
import { createSelector } from "../selector.js";

import { document } from "./document.js";
import { rootDocRef } from "./rootDocRef.js";

/**
 * Selects the parent document of `docRef` within the given relationship, i.e. the document
 * whose entity plays `role` on the other end of a `relationshipName` link. Resolves ambiguity
 * (multiple candidate parents) by preferring the candidate reachable from the root document.
 *
 * @experimental
 */
export function parent(
	activityId: string,
	docRef: string,
	relationshipName: string,
	role: string
): Selector<object | undefined> {
	return (state) => {
		const parentDocRef = parentDocRefReselect(state, activityId, docRef, relationshipName, role);

		return parentDocRef ? document(activityId, parentDocRef)(state) : undefined;
	};
}

const parentDocRefReselect: (
	state: object,
	activityId: string,
	docRef: string,
	relationshipName: string,
	role: string
) => string | undefined = createSelector(
	[
		(state: object, activityId: string) => DocumentGraphSelectors.documentGraph(activityId)(state),
		(state: object, activityId: string) => rootDocRef(activityId)(state),
		(_state: object, _activityId: string, docRef: string) => docRef,
		(_state: object, _activityId: string, _docRef: string, relationshipName: string) => relationshipName,
		(_state: object, _activityId: string, _docRef: string, _relationshipName: string, role: string) => role
	],
	(documentGraphValue, rootDocRefValue, docRef, relationshipName, role): string | undefined => {
		if (!documentGraphValue) {
			return undefined;
		}

		return resolveParentDocRef(documentGraphValue, rootDocRefValue, docRef, relationshipName, role);
	}
);

function resolveParentDocRef(
	documentGraph: DocumentGraph,
	rootDocRef: string | undefined,
	docRef: string,
	relationshipName: string,
	role: string
): string | undefined {
	const candidates = findParentCandidates(documentGraph, docRef, relationshipName, role);

	if (candidates.length <= 1) {
		return candidates[0];
	}

	const firstMatch = candidates[0];

	for (const candidate of candidates) {
		if (!rootDocRef || isReachableFromRoot(documentGraph, rootDocRef, candidate)) {
			return candidate;
		}
	}

	return firstMatch;
}

/**
 * Collects candidate parent docRefs linked to `docRef`, optionally filtered by relationship
 * name and role. Omitting `relationshipName`/`role` returns every direct neighbor, deduplicated.
 *
 * @internal
 */
export function findParentCandidates(
	documentGraph: DocumentGraph,
	docRef: string,
	relationshipName?: string,
	role?: string
): string[] {
	const linkIds = documentGraph.links.linkIdsByDocId[docRef];

	if (!linkIds) {
		return [];
	}

	const candidates: string[] = [];

	for (const linkId of linkIds) {
		const link = documentGraph.links.byId[linkId];

		if (
			!link ||
			(relationshipName !== undefined && link.linkRef.linkDescriptor.relationshipModel !== relationshipName)
		) {
			continue;
		}

		for (const entity of link.linkRef.linkDescriptor.entities) {
			if (entity.docRef === docRef || (role !== undefined && entity.role !== role)) {
				continue;
			}

			if (!candidates.includes(entity.docRef)) {
				candidates.push(entity.docRef);
			}
		}
	}

	return candidates;
}
