// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Selector } from "@com.mgmtp.a12.client/client-core";
import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";

import { Changelog, DocumentGraph } from "../../state.js";
import { isDraftingDocRef } from "../../utils/linkIdAndDocRef.js";
import { DocumentGraphSelectors } from "../documentGraph.js";
import { createSelector } from "../selector.js";

import { changelog } from "./changelog.js";
import { computeRetractedLinkOwnDocumentDocRefs } from "./computeRetractedLinkOwnDocumentDocRefs.js";
import type { OrderedChangeEntry } from "./effectiveChangesOrdering.js";
import { sortEffectiveChangesForPersist } from "./effectiveChangesOrdering.js";
import type { IndexedChange, LinkAccumulatorState, LinkChangeAccumulator } from "./linkAccumulatorState.js";
import { foldLinkAccumulatorState } from "./linkAccumulatorState.js";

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

		const retractedLinkOwnDocumentDocRefs = computeRetractedLinkOwnDocumentDocRefs(linkAccumulatorByIdentifierMap);

		for (const docRef of retractedLinkOwnDocumentDocRefs) {
			documentAdditionByReferenceMap.delete(docRef);
			documentUpdateByReferenceMap.delete(docRef);
		}

		removeChangesForPrunedDocuments(documentAdditionByReferenceMap, documentUpdateByReferenceMap, documentGraph);

		const orderedChangeEntries: OrderedChangeEntry[] = [];
		appendDocumentAdditions(orderedChangeEntries, documentAdditionByReferenceMap);
		appendDocumentUpdates(orderedChangeEntries, documentUpdateByReferenceMap);
		appendLinkChanges(orderedChangeEntries, linkAccumulatorByIdentifierMap);

		appendFallbackChanges(orderedChangeEntries, documentGraph, descriptor, retractedLinkOwnDocumentDocRefs);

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

// Unsaveable by construction: getDocument (documentResolvers.ts) resolves bodies exclusively from the graph.
function removeChangesForPrunedDocuments(
	documentAdditionByReferenceMap: Map<string, DocumentAdditionEntry>,
	documentUpdateByReferenceMap: Map<string, DocumentUpdateEntry>,
	documentGraph: DocumentGraph | undefined
): void {
	if (!documentGraph) {
		return;
	}

	const byDocRef = documentGraph.documents.byDocRef ?? {};

	for (const docRef of documentAdditionByReferenceMap.keys()) {
		if (!(docRef in byDocRef)) {
			documentAdditionByReferenceMap.delete(docRef);
		}
	}

	for (const docRef of documentUpdateByReferenceMap.keys()) {
		if (!(docRef in byDocRef)) {
			documentUpdateByReferenceMap.delete(docRef);
		}
	}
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
	descriptor: { instance?: string; model?: string },
	retractedLinkOwnDocumentDocRefs: ReadonlySet<string>
): void {
	if (entries.filter(({ change }) => change.kind === "docAdded" || change.kind === "docChanged").length > 0) {
		return;
	}

	if (documentGraph) {
		const byDocRef = documentGraph.documents.byDocRef ?? {};
		const ownLinkDocumentDocRefs = linkOwnDocumentDocRefs(documentGraph);
		let index = 0;

		for (const [docRef, node] of Object.entries(byDocRef)) {
			if (ownLinkDocumentDocRefs.has(docRef) || retractedLinkOwnDocumentDocRefs.has(docRef)) {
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

function finalizeLinkChangeAccumulator(accumulator: LinkChangeAccumulator): OrderedChangeEntry[] {
	return finalizeLinkAccumulatorState(foldLinkAccumulatorState(accumulator));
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
		case "restored":
			return state.modification ? [{ index: state.modification.index, change: state.modification.change }] : [];
		case "added": {
			const effectiveAddition = foldModificationIntoAddition(state.entry, state.modification);

			return [{ index: state.entry.index, change: effectiveAddition }];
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
