// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Selector } from "@com.mgmtp.a12.client/client-core";

import type { DocumentGraph } from "../../state.js";
import { matchesDistinctParticipants } from "../../utils/linkParticipantPredicate.js";
import { DocumentGraphSelectors } from "../documentGraph.js";
import { createSelector } from "../selector.js";

import { resolveLinkDocument } from "./base.js";
import type { FindLinkResult } from "./types.js";

/**
 * Enumerates links currently held in the activity's current document and link state, optionally
 * filtered by source document, relationship name, and/or target role — each filter is independent
 * and optional. The changelog is never consulted, so a link no longer present there (e.g. deleted
 * this session) is not returned; use `ChangelogSelectors.deletedLink`/`deletedLinkByParticipants`
 * for that case. Entity order is not normalized (unlike `linkByParticipants`); each result's
 * `linkRef` is always defined, while `linkDocument` is `undefined` for links with no link document.
 *
 * `DocumentSelectors.documents` is the sibling read when only the target documents are needed.
 *
 * @experimental
 */
export function links(
	activityId: string,
	sourceDocRef?: string,
	relationshipName?: string,
	targetRole?: string
): Selector<readonly FindLinkResult[]> {
	return (state) => linksReselect(state, activityId, sourceDocRef, relationshipName, targetRole);
}

const linksReselect = createSelector(
	[
		(state: object, activityId: string) => DocumentGraphSelectors.documentGraph(activityId)(state),
		(_state: object, _activityId: string, sourceDocRef: string | undefined) => sourceDocRef,
		(_state: object, _activityId: string, _sourceDocRef: string | undefined, relationshipName: string | undefined) =>
			relationshipName,
		(
			_state: object,
			_activityId: string,
			_sourceDocRef: string | undefined,
			_relationshipName: string | undefined,
			targetRole: string | undefined
		) => targetRole
	],
	(documentGraph, sourceDocRef, relationshipName, targetRole): readonly FindLinkResult[] => {
		if (!documentGraph) {
			return [];
		}

		const results: FindLinkResult[] = [];

		// Entity order isn't normalized (unlike `linkByParticipants`) because no source role is
		// declared here to sort against.
		for (const link of Object.values(documentGraph.links.byId)) {
			if (matchesLinkTarget(link, sourceDocRef, relationshipName, targetRole)) {
				results.push([link.linkRef, resolveLinkDocument(documentGraph, link)]);
			}
		}

		return results;
	}
);

/**
 * Relationship-model equality, then delegates source/target participant matching to
 * `linkParticipantPredicate.ts`'s `matchesDistinctParticipants` — the single source of truth shared
 * with `link/base.ts`'s `matches`. `changelog/lifecycle.ts`'s `resolveTargetDocRef` shares the same
 * module's sibling `findDistinctTargetEntity`, not `matchesDistinctParticipants` itself.
 * @internal
 */
export function matchesLinkTarget(
	link: DocumentGraph.Link,
	sourceDocRef: string | undefined,
	relationshipName: string | undefined,
	targetRole: string | undefined
): boolean {
	const descriptor = link.linkRef.linkDescriptor;

	if (relationshipName !== undefined && descriptor.relationshipModel !== relationshipName) {
		return false;
	}

	return matchesDistinctParticipants(
		descriptor.entities,
		sourceDocRef ? (entity) => entity.docRef === sourceDocRef : undefined,
		targetRole ? (entity) => entity.role === targetRole : undefined
	);
}
