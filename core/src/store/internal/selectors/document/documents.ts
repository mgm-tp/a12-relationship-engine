// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Selector } from "@com.mgmtp.a12.client/client-core";

import { DocumentGraphSelectors } from "../documentGraph.js";
import { resolveLoadedDocumentByDocRef } from "../documentGraph/utils.js";
// Reuses the predicate shared with LinkSelectors.links, itself delegating source/target distinctness
// to LinkParticipantPredicate (utils/linkParticipantPredicate.ts) — no cycle since link/links.ts never
// imports document/.
import { matchesLinkTarget } from "../link/links.js";
import { createSelector } from "../selector.js";

/**
 * Selects the documents on the other end of `sourceDocRef`'s links in the activity's current
 * document and link state, optionally narrowed to one relationship and/or one target role.
 * `sourceDocRef` is required and scoped to a single anchor per call — the anchor document itself is
 * never included; results are deduplicated, unranked, and omit documents not currently loaded. The
 * changelog is never consulted, so deleted or pending links contribute nothing; use
 * `ChangelogSelectors.deletedLink`/`deletedLinkByParticipants` for that data.
 *
 * With both filters omitted, prefer `DocumentSelectors.parents(activityId, docRef)` instead.
 * `LinkSelectors.links` is the read to use when link identity is needed.
 *
 * @experimental
 */
export function documents(
	activityId: string,
	sourceDocRef: string,
	relationshipName?: string,
	targetRole?: string
): Selector<object[]> {
	return (state) => documentsReselect(state, activityId, sourceDocRef, relationshipName, targetRole);
}

// With no relationship/targetRole filters, this walks the same links as `parents(activityId,
// sourceDocRef)` and returns the same deduplicated, unranked set — callers with no filters should
// call `parents` directly rather than narrowing this to a no-op.
const documentsReselect = createSelector(
	[
		(state: object, activityId: string) => DocumentGraphSelectors.documentGraph(activityId)(state),
		(_state: object, _activityId: string, sourceDocRef: string) => sourceDocRef,
		(_state: object, _activityId: string, _sourceDocRef: string, relationshipName: string | undefined) =>
			relationshipName,
		(
			_state: object,
			_activityId: string,
			_sourceDocRef: string,
			_relationshipName: string | undefined,
			targetRole: string | undefined
		) => targetRole
	],
	(documentGraph, sourceDocRef, relationshipName, targetRole): object[] => {
		if (!documentGraph) {
			return [];
		}

		const linkIds = documentGraph.links.linkIdsByDocId[sourceDocRef];

		if (!linkIds) {
			return [];
		}

		const targetDocRefs: string[] = [];

		for (const linkId of linkIds) {
			const link = documentGraph.links.byId[linkId];

			if (!link || !matchesLinkTarget(link, sourceDocRef, relationshipName, targetRole)) {
				continue;
			}

			for (const entity of link.linkRef.linkDescriptor.entities) {
				if (entity.docRef === sourceDocRef || (targetRole !== undefined && entity.role !== targetRole)) {
					continue;
				}

				if (!targetDocRefs.includes(entity.docRef)) {
					targetDocRefs.push(entity.docRef);
				}
			}
		}

		// Unranked, like `parents` (no reachability tiebreak); documents not currently loaded are
		// silently omitted rather than erroring, also matching `parents`.
		return targetDocRefs
			.map((candidateDocRef) => resolveLoadedDocumentByDocRef(documentGraph, candidateDocRef))
			.filter((document): document is object => document !== undefined);
	}
);
