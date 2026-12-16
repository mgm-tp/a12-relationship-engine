// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Selector } from "@com.mgmtp.a12.client/client-core";

import { DocumentGraphSelectors } from "../documentGraph.js";
import { resolveLoadedDocumentByDocRef } from "../documentGraph/utils.js";
import { createSelector } from "../selector.js";

import { findParentCandidates } from "./parent.js";

/**
 * Selects all direct parent documents of `docRef`, across any relationship/role. Unlike
 * `parent`, this returns every matching candidate unranked (no reachability tiebreak).
 *
 * Need the link identity, not just the document? Use `LinkSelectors.links`. Need these same
 * neighbours narrowed by relationship and/or target role? Use
 * `DocumentSelectors.documents(activityId, sourceDocRef, relationshipName?, targetRole?)`.
 *
 * @experimental
 */
export function parents(activityId: string, docRef: string): Selector<object[]> {
	return (state) => parentsReselect(state, activityId, docRef);
}

const parentsReselect: (state: object, activityId: string, docRef: string) => object[] = createSelector(
	[
		(state: object, activityId: string) => DocumentGraphSelectors.documentGraph(activityId)(state),
		(_state: object, _activityId: string, docRef: string) => docRef
	],
	(documentGraph, docRef): object[] => {
		if (!documentGraph) {
			return [];
		}

		return findParentCandidates(documentGraph, docRef)
			.map((candidateDocRef) => resolveLoadedDocumentByDocRef(documentGraph, candidateDocRef))
			.filter((document): document is object => document !== undefined);
	}
);
