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

import { Changelog } from "../../state.js";

/**
 * One collected changelog entry produced by {@link effectiveChanges}'s change-collection pass,
 * paired with its original changelog index for tie-breaking.
 * @internal
 */
export interface OrderedChangeEntry {
	readonly index: number;
	readonly change: Changelog.Change;
}

/**
 * Sorts effective-change entries into a global deletions-then-modifications-then-additions order
 * (`internal-changelog-document-graph.adoc` — Effective-changes deduplication).
 * Sort key is `(priority, sourceGroupKey, originalIndex)`, compared lexicographically component by
 * component — priority-primary, not source-group-primary. See the adoc section for the full design
 * rationale.
 * @internal
 */
export function sortEffectiveChangesForPersist(entries: readonly OrderedChangeEntry[]): OrderedChangeEntry[] {
	return [...entries].sort((left, right) => compareChangeSortKeys(sortKeyOf(left), sortKeyOf(right)));
}

interface ChangeSortKey {
	readonly priority: number;
	readonly sourceGroupKey: string;
	readonly originalIndex: number;
}

function sortKeyOf(entry: OrderedChangeEntry): ChangeSortKey {
	return {
		priority: linkChangeSortPriority(entry.change),
		sourceGroupKey: sourceGroupKeyOf(entry.change),
		originalIndex: entry.index
	};
}

function compareChangeSortKeys(left: ChangeSortKey, right: ChangeSortKey): number {
	if (left.priority !== right.priority) {
		return left.priority - right.priority;
	}

	if (left.sourceGroupKey !== right.sourceGroupKey) {
		return left.sourceGroupKey < right.sourceGroupKey ? -1 : 1;
	}

	return left.originalIndex - right.originalIndex;
}

/**
 * Deterministic per-link group key: the lexicographic minimum entity docRef, identical for a given
 * link's add/delete/modify entries regardless of stored entity order (entities are not normalized
 * when a link is recorded — see `links.ts`). Non-link changes get the empty-string sentinel, which
 * never collides with a real (non-empty) docRef.
 */
function sourceGroupKeyOf(change: Changelog.Change): string {
	if (
		Changelog.LinkAdded.isInstance(change) ||
		Changelog.LinkDeleted.isInstance(change) ||
		Changelog.LinkDocChanged.isInstance(change)
	) {
		return minEntityDocRef(change.linkRef.linkDescriptor.entities);
	}

	return "";
}

function minEntityDocRef(entities: readonly { readonly docRef: string }[]): string {
	return entities.map((entity) => entity.docRef).sort()[0] ?? "";
}

/**
 * Global sort priority: deletions (0) before modifications (1) before additions (2). Non-link
 * changes get the modification tier.
 */
function linkChangeSortPriority(change: Changelog.Change): number {
	if (Changelog.LinkDeleted.isInstance(change)) {
		return 0;
	}

	if (Changelog.LinkAdded.isInstance(change)) {
		return 2;
	}

	return 1;
}
