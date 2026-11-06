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

import { Changelog, type DocumentGraph } from "../../state.js";
import { findDistinctTargetEntity } from "../../utils/linkParticipantPredicate.js";
import { documentGraph } from "../documentGraph/base.js";
import { isExcludeMode } from "../model/base.js";
import { createSelector } from "../selector.js";

import { changelog } from "./changelog.js";
import { lifecycleStatesByDoc } from "./lifecycle.js";

/**
 * A document that exists only in the changelog (docAdded) but not yet persisted in DS.
 * @experimental
 */
export interface DraftingDocumentEntry {
	readonly docRef: string;
	readonly document: object;
	readonly documentModelName: string;
	/**
	 * Identifier of the `linkAdded` change that links this drafting document into the relationship,
	 * when one exists. Required by exclude-mode consumers that key rows by `linkId`.
	 */
	readonly linkId?: string;
}

/** A `linkAdded` entry's resolved target in exclude mode, from the changelog snapshot or, for a snapshot-less inherited parent link, the Document Graph. @experimental */
export interface DraftingLinkEntry {
	readonly linkId: string;
	readonly targetDocRef: string;
	readonly targetDocument: object;
	readonly targetDocumentModelName: string;
}

/**
 * Returns locally created documents (docAdded) that are in the lifecycle.added set for the given
 * relationship and target role, including `inherited: true` entries seeded from the parent that DS
 * has not yet seen. See `lifecycleStatesByDoc` for the `sourceDocRef` widening contract.
 * @experimental
 */
export function draftingDocs(
	activityId: string,
	sourceDocRef: string | undefined,
	relationshipName: string,
	targetRole: string
): Selector<readonly DraftingDocumentEntry[]> {
	return (state) => draftingDocsReselect(state, activityId, relationshipName, sourceDocRef, targetRole);
}

const draftingDocsReselect = createSelector(
	[
		(state: object, activityId: string) => changelog(activityId)(state),
		(_state: object, _activityId: string, relationshipName: string) => relationshipName,
		(_state: object, _activityId: string, _relationshipName: string, sourceDocRef: string | undefined) => sourceDocRef,
		(
			_state: object,
			_activityId: string,
			_relationshipName: string,
			_sourceDocRef: string | undefined,
			targetRole: string
		) => targetRole,
		(
			state: object,
			activityId: string,
			relationshipName: string,
			sourceDocRef: string | undefined,
			targetRole: string
		) => lifecycleStatesByDoc(activityId, sourceDocRef, relationshipName, targetRole)(state)
	],
	(changelogEntry, relationshipName, sourceDocRef, targetRole, lifecycle): readonly DraftingDocumentEntry[] => {
		if (!changelogEntry) {
			return [];
		}

		const docAddedByRef = new Map<string, { document: object; documentModelName: string; linkId?: string }>();

		for (const change of changelogEntry.changes) {
			if (Changelog.DocAdded.isInstance(change)) {
				docAddedByRef.set(change.docRef, { document: change.document, documentModelName: change.documentModelName });
			}
		}

		if (docAddedByRef.size === 0) {
			return [];
		}

		for (const change of changelogEntry.changes) {
			if (!Changelog.LinkAdded.isInstance(change)) {
				continue;
			}

			const { linkDescriptor } = change.linkRef;

			if (linkDescriptor.relationshipModel !== relationshipName) {
				continue;
			}

			if (sourceDocRef && !linkDescriptor.entities.some((e) => e.docRef === sourceDocRef)) {
				continue;
			}

			const targetEntity = targetRole
				? linkDescriptor.entities.find((e) => e.role === targetRole)
				: linkDescriptor.entities.find((e) => e.docRef !== sourceDocRef);
			const targetDocRef = targetEntity?.docRef;

			if (!targetDocRef) {
				continue;
			}

			const existing = docAddedByRef.get(targetDocRef);

			if (existing && existing.linkId === undefined) {
				existing.linkId = change.linkId;
			}
		}

		const entries: DraftingDocumentEntry[] = [];

		for (const docRef of lifecycle.added) {
			const added = docAddedByRef.get(docRef);

			if (added) {
				entries.push({
					docRef,
					document: added.document,
					documentModelName: added.documentModelName,
					linkId: added.linkId
				});
			}
		}

		return entries;
	}
);

/** Returns `linkAdded` entries with a target snapshot — minus withdrawn and `docAdded`-covered ones — falling back to a `"loaded"` Document Graph node in exclude mode. @experimental */
export function draftingLinks(
	activityId: string,
	sourceDocRef: string | undefined,
	relationshipName: string,
	targetRole: string
): Selector<readonly DraftingLinkEntry[]> {
	return (state) => draftingLinksResolvedReselect(state, activityId, relationshipName, sourceDocRef, targetRole);
}

/** A `draftingLinksReselect` candidate whose snapshot may still be missing, resolved later by `draftingLinksResolvedReselect`. */
interface DraftingLinkCandidate {
	readonly linkId: string;
	readonly targetDocRef: string;
	readonly targetDocument?: object;
	readonly targetDocumentModelName?: string;
	readonly needsGraphFallback: boolean;
}

function resolveDraftingLinkFallbacks(
	candidates: readonly DraftingLinkCandidate[],
	graph: DocumentGraph | undefined
): readonly DraftingLinkEntry[] {
	const entries: DraftingLinkEntry[] = [];

	for (const candidate of candidates) {
		let targetDocument = candidate.targetDocument;
		let targetDocumentModelName = candidate.targetDocumentModelName;

		if (candidate.needsGraphFallback && (!targetDocument || !targetDocumentModelName)) {
			const fallbackNode = graph?.documents.byDocRef[candidate.targetDocRef];
			const loadedNode = fallbackNode?.loadingState === "loaded" ? fallbackNode : undefined;

			targetDocument = targetDocument ?? loadedNode?.document;
			targetDocumentModelName = targetDocumentModelName ?? loadedNode?.documentModelName;
		}

		if (!targetDocument || !targetDocumentModelName) {
			continue;
		}

		entries.push({
			linkId: candidate.linkId,
			targetDocRef: candidate.targetDocRef,
			targetDocument,
			targetDocumentModelName
		});
	}

	return entries;
}

/** Separate second memoization stage so the volatile Document Graph reference only re-triggers this cheap resolve, not the full link scan. */
const draftingLinksResolvedReselect = createSelector(
	[
		(
			state: object,
			activityId: string,
			relationshipName: string,
			sourceDocRef: string | undefined,
			targetRole: string
		) => draftingLinksReselect(state, activityId, relationshipName, sourceDocRef, targetRole),
		(state: object, activityId: string) => documentGraph(activityId)(state)
	],
	(candidates, graph): readonly DraftingLinkEntry[] => resolveDraftingLinkFallbacks(candidates, graph)
);

const draftingLinksReselect = createSelector(
	[
		(state: object, activityId: string) => changelog(activityId)(state),
		(_state: object, _activityId: string, relationshipName: string) => relationshipName,
		(_state: object, _activityId: string, _relationshipName: string, sourceDocRef: string | undefined) => sourceDocRef,
		(
			_state: object,
			_activityId: string,
			_relationshipName: string,
			_sourceDocRef: string | undefined,
			targetRole: string
		) => targetRole,
		(state: object, activityId: string, relationshipName: string) => isExcludeMode(activityId, relationshipName)(state)
	],
	(changelogEntry, relationshipName, sourceDocRef, targetRole, excludeMode): readonly DraftingLinkCandidate[] => {
		if (!changelogEntry) {
			return [];
		}

		const deletedLinkIds = new Set<string>();
		const docAddedRefs = new Set<string>();

		for (const change of changelogEntry.changes) {
			if (Changelog.LinkDeleted.isInstance(change)) {
				deletedLinkIds.add(change.linkId);
			}

			if (Changelog.DocAdded.isInstance(change)) {
				docAddedRefs.add(change.docRef);
			}
		}

		const candidates: DraftingLinkCandidate[] = [];

		for (const change of changelogEntry.changes) {
			if (!Changelog.LinkAdded.isInstance(change)) {
				continue;
			}

			if (change.linkRef.linkDescriptor.relationshipModel !== relationshipName) {
				continue;
			}

			if (deletedLinkIds.has(change.linkId)) {
				continue;
			}

			// For a binary link, matching the non-target entity by docRef alone is equivalent to docRef+role.
			const targetDocRef = findDistinctTargetEntity(
				change.linkRef.linkDescriptor.entities,
				sourceDocRef ? (entity) => entity.docRef === sourceDocRef : undefined,
				(entity) => entity.role === targetRole
			)?.docRef;

			if (!targetDocRef || docAddedRefs.has(targetDocRef)) {
				continue;
			}

			candidates.push({
				linkId: change.linkId,
				targetDocRef,
				targetDocument: change.targetDocument,
				targetDocumentModelName: change.targetDocumentModelName,
				needsGraphFallback: excludeMode && Boolean(change.inherited)
			});
		}

		return candidates;
	}
);
