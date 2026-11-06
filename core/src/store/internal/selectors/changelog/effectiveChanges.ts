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
import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";

import { Changelog, DocumentGraph } from "../../state.js";
import { isDraftingDocRef } from "../../utils/linkIdAndDocRef.js";
import { DocumentGraphSelectors } from "../documentGraph.js";
import { createSelector } from "../selector.js";

import { changelog } from "./changelog.js";
import type { OrderedChangeEntry } from "./effectiveChangesOrdering.js";
import { sortEffectiveChangesForPersist } from "./effectiveChangesOrdering.js";

/**
 * Computes the net effective changes for the activity's changelog, collapsing redundant entries.
 * Excludes the 2 internal-only kinds (`CdmRootComputed`, `SubDocumentGraphAdded`). Inherited
 * entries are intentionally included so the persist path can send injected links to DataServices.
 * @experimental
 */
export function effectiveChanges(activityId: string): Selector<readonly Changelog.Change[]> {
	return (state) => effectiveChangesReselect(state, activityId);
}

const effectiveChangesReselect = createSelector(
	[
		(state: object, activityId: string) => changelog(activityId)(state),
		(state: object, activityId: string) => DocumentGraphSelectors.documentGraph(activityId)(state),
		(state: object, activityId: string) => ActivitySelectors.activityPropById(activityId, (a) => a?.descriptor)(state)
	],
	(changelogEntry, documentGraph, descriptor): readonly Changelog.Change[] => {
		if (!changelogEntry || !descriptor) {
			return [];
		}

		const documentAdditionByReferenceMap = new Map<string, DocumentAdditionEntry>();
		const documentUpdateByReferenceMap = new Map<string, DocumentUpdateEntry>();
		const linkAccumulatorByIdentifierMap = new Map<string, LinkChangeAccumulator>();

		changelogEntry.changes.forEach((change, changeIndex) => {
			if (isRootDocumentChange(change)) {
				return;
			}

			if (Changelog.DocAdded.isInstance(change)) {
				recordDocumentAddition(change, changeIndex, documentAdditionByReferenceMap, documentUpdateByReferenceMap);
			} else if (Changelog.DocChanged.isInstance(change)) {
				recordDocumentUpdate(change, changeIndex, documentAdditionByReferenceMap, documentUpdateByReferenceMap);
			} else if (
				Changelog.LinkAdded.isInstance(change) ||
				Changelog.LinkDeleted.isInstance(change) ||
				Changelog.LinkDocChanged.isInstance(change)
			) {
				recordLinkChange(change, changeIndex, linkAccumulatorByIdentifierMap);
			}
		});

		const orderedChangeEntries: OrderedChangeEntry[] = [];
		appendDocumentAdditions(orderedChangeEntries, documentAdditionByReferenceMap);
		appendDocumentUpdates(orderedChangeEntries, documentUpdateByReferenceMap);
		appendLinkChanges(orderedChangeEntries, linkAccumulatorByIdentifierMap);

		appendFallbackChanges(orderedChangeEntries, documentGraph, descriptor);

		return sortEffectiveChangesForPersist(orderedChangeEntries).map((entry) => entry.change);
	}
);

interface DocumentAdditionEntry {
	readonly change: Changelog.DocAdded;
	readonly index: number;
}

interface DocumentUpdateEntry {
	change: Changelog.DocChanged;
	readonly firstIndex: number;
}

interface LinkChangeAccumulator {
	entries: Array<{
		readonly change: Changelog.LinkAdded | Changelog.LinkDeleted | Changelog.LinkDocChanged;
		readonly index: number;
	}>;
}

/** @internal */
export function isRootDocumentChange(change: Changelog.Change): boolean {
	if (Changelog.CdmRootComputed.isInstance(change)) {
		return true;
	}

	if (Changelog.DocAdded.isInstance(change) || Changelog.DocChanged.isInstance(change)) {
		return change.docRef === DocumentGraph.ROOT_DOC_REF;
	}

	return false;
}

function recordDocumentAddition(
	change: Changelog.DocAdded,
	changeIndex: number,
	documentAdditionByReferenceMap: Map<string, DocumentAdditionEntry>,
	documentUpdateByReferenceMap: Map<string, DocumentUpdateEntry>
): void {
	documentAdditionByReferenceMap.set(change.docRef, { change, index: changeIndex });
	documentUpdateByReferenceMap.delete(change.docRef);
}

function recordDocumentUpdate(
	change: Changelog.DocChanged,
	changeIndex: number,
	documentAdditionByReferenceMap: Map<string, DocumentAdditionEntry>,
	documentUpdateByReferenceMap: Map<string, DocumentUpdateEntry>
): void {
	if (documentAdditionByReferenceMap.has(change.docRef)) {
		return;
	}

	const existingEntry = documentUpdateByReferenceMap.get(change.docRef);

	if (existingEntry) {
		existingEntry.change = change;

		return;
	}

	documentUpdateByReferenceMap.set(change.docRef, { change, firstIndex: changeIndex });
}

function recordLinkChange(
	change: Changelog.LinkAdded | Changelog.LinkDeleted | Changelog.LinkDocChanged,
	changeIndex: number,
	linkAccumulatorByIdentifierMap: Map<string, LinkChangeAccumulator>
): void {
	const linkIdentifier = change.linkId;
	const existingAccumulator = linkAccumulatorByIdentifierMap.get(linkIdentifier);

	if (!existingAccumulator) {
		const freshAccumulator: LinkChangeAccumulator = { entries: [] };
		linkAccumulatorByIdentifierMap.set(linkIdentifier, freshAccumulator);
		applyLinkChangeToAccumulator(freshAccumulator, change, changeIndex);

		return;
	}

	applyLinkChangeToAccumulator(existingAccumulator, change, changeIndex);
}

function applyLinkChangeToAccumulator(
	accumulator: LinkChangeAccumulator,
	change: Changelog.LinkAdded | Changelog.LinkDeleted | Changelog.LinkDocChanged,
	changeIndex: number
): void {
	accumulator.entries.push({ change, index: changeIndex });
}

function appendDocumentAdditions(
	orderedChangeEntries: OrderedChangeEntry[],
	documentAdditionByReferenceMap: Map<string, DocumentAdditionEntry>
): void {
	for (const documentAdditionEntry of documentAdditionByReferenceMap.values()) {
		orderedChangeEntries.push({ index: documentAdditionEntry.index, change: documentAdditionEntry.change });
	}
}

function appendDocumentUpdates(
	orderedChangeEntries: OrderedChangeEntry[],
	documentUpdateByReferenceMap: Map<string, DocumentUpdateEntry>
): void {
	for (const documentUpdateEntry of documentUpdateByReferenceMap.values()) {
		orderedChangeEntries.push({ index: documentUpdateEntry.firstIndex, change: documentUpdateEntry.change });
	}
}

function appendLinkChanges(
	orderedChangeEntries: OrderedChangeEntry[],
	linkAccumulatorByIdentifierMap: Map<string, LinkChangeAccumulator>
): void {
	for (const linkChangeAccumulator of linkAccumulatorByIdentifierMap.values()) {
		const finalizedEntries = finalizeLinkChangeAccumulator(linkChangeAccumulator);

		for (const finalizedEntry of finalizedEntries) {
			orderedChangeEntries.push(finalizedEntry);
		}
	}
}

function appendFallbackChanges(
	entries: OrderedChangeEntry[],
	documentGraph: DocumentGraph | undefined,
	descriptor: { instance?: string; model?: string }
): void {
	if (entries.filter(({ change }) => change.kind === "docAdded" || change.kind === "docChanged").length > 0) {
		return;
	}

	if (documentGraph) {
		const byDocRef = documentGraph.documents.byDocRef ?? {};
		const ownLinkDocumentDocRefs = linkOwnDocumentDocRefs(documentGraph);
		let index = 0;

		for (const [docRef, node] of Object.entries(byDocRef)) {
			if (ownLinkDocumentDocRefs.has(docRef)) {
				continue;
			}

			if (isDraftingDocRef(docRef) && node.loadingState === "loaded") {
				const fallbackDocAdded: Changelog.DocAdded = {
					kind: "docAdded",
					docRef,
					document: node.document,
					documentModelName: node.documentModelName
				};

				entries.push({ index: index++, change: fallbackDocAdded });
			}
		}

		return;
	}

	const { instance, model } = descriptor;

	if (instance && model && isDraftingDocRef(instance)) {
		const fallbackDocChanged: Changelog.DocChanged = {
			kind: "docChanged",
			docRef: instance,
			document: {},
			documentModelName: model
		};

		entries.push({ index: 0, change: fallbackDocChanged });
	}
}

function linkOwnDocumentDocRefs(documentGraph: DocumentGraph): ReadonlySet<string> {
	const docRefs = new Set<string>();

	for (const { linkDocRef } of Object.values(documentGraph.links.byId)) {
		if (linkDocRef) {
			docRefs.add(linkDocRef);
		}
	}

	return docRefs;
}

interface IndexedChange<C> {
	readonly change: C;
	readonly index: number;
}

/**
 * Net effective state of a single link's accumulated changelog entries, folded one entry at a time by
 * {@link stepLinkAccumulatorState}. Mirrors the pure-step discriminated-union shape used by `classifyNext`
 * (`lifecycle.ts`) and `deletedLink.ts`'s anchor scan for the same add/delete/modify domain.
 */
type LinkAccumulatorState =
	| { readonly kind: "empty" }
	| { readonly kind: "modifiedOnly"; readonly entry: IndexedChange<Changelog.LinkDocChanged> }
	| {
			readonly kind: "added";
			readonly entry: IndexedChange<Changelog.LinkAdded>;
			readonly modification?: IndexedChange<Changelog.LinkDocChanged>;
			readonly precedingDeletion?: IndexedChange<Changelog.LinkDeleted>;
			readonly hasEverAdded: true;
	  }
	| { readonly kind: "deleted"; readonly entry: IndexedChange<Changelog.LinkDeleted>; readonly hasEverAdded: boolean };

function finalizeLinkChangeAccumulator(accumulator: LinkChangeAccumulator): OrderedChangeEntry[] {
	const finalState = accumulator.entries.reduce<LinkAccumulatorState>(stepLinkAccumulatorState, { kind: "empty" });

	return finalizeLinkAccumulatorState(finalState);
}

function stepLinkAccumulatorState(
	state: LinkAccumulatorState,
	entry: IndexedChange<Changelog.LinkAdded | Changelog.LinkDeleted | Changelog.LinkDocChanged>
): LinkAccumulatorState {
	if (Changelog.LinkAdded.isInstance(entry.change)) {
		return {
			kind: "added",
			entry: entry as IndexedChange<Changelog.LinkAdded>,
			precedingDeletion: state.kind === "deleted" ? state.entry : undefined,
			hasEverAdded: true
		};
	}

	if (Changelog.LinkDeleted.isInstance(entry.change)) {
		return {
			kind: "deleted",
			entry: entry as IndexedChange<Changelog.LinkDeleted>,
			hasEverAdded: state.kind === "added" || (state.kind === "deleted" && state.hasEverAdded)
		};
	}

	// linkDocChanged: folds into a preceding addition, is a no-op after a deletion (the link no longer
	// exists), or — if no lifecycle event has occurred yet — is tracked standalone via "modifiedOnly".
	const modificationEntry = entry as IndexedChange<Changelog.LinkDocChanged>;

	if (state.kind === "added") {
		return { ...state, modification: modificationEntry };
	}

	if (state.kind === "deleted") {
		return state;
	}

	return { kind: "modifiedOnly", entry: modificationEntry };
}

function finalizeLinkAccumulatorState(state: LinkAccumulatorState): OrderedChangeEntry[] {
	switch (state.kind) {
		case "empty":
			return [];
		case "modifiedOnly":
			return [{ index: state.entry.index, change: state.entry.change }];
		case "deleted":
			// An addition anywhere before the terminal deletion cancels out (add→delete neutralised);
			// a deletion with no addition in the link's history persists as-is.
			return state.hasEverAdded ? [] : [{ index: state.entry.index, change: state.entry.change }];
		case "added": {
			const effectiveAddition = foldModificationIntoAddition(state.entry, state.modification);
			const additionEntry: OrderedChangeEntry = { index: state.entry.index, change: effectiveAddition };

			return state.precedingDeletion
				? [{ index: state.precedingDeletion.index, change: state.precedingDeletion.change }, additionEntry]
				: [additionEntry];
		}
	}
}

function foldModificationIntoAddition(
	additionEntry: IndexedChange<Changelog.LinkAdded>,
	modificationEntry?: IndexedChange<Changelog.LinkDocChanged>
): Changelog.LinkAdded {
	if (!modificationEntry || !modificationEntry.change.linkDocument) {
		return additionEntry.change;
	}

	return { ...additionEntry.change, linkDocument: modificationEntry.change.linkDocument };
}
