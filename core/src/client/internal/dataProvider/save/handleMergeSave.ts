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

import { put, call, select, type SagaGenerator } from "typed-redux-saga";

import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import type { DataProvider } from "@com.mgmtp.a12.client/client-core";

import {
	ChangelogSelectors,
	Changelog,
	DocumentGraph,
	DocumentSelectors,
	RelationshipEngineActions,
	isDraftingDocRef,
	nextDraftingDocRef
} from "../../../../store/index.js";

import { finalizeSave } from "./finalizeSave.js";
import { isLinkChange, type LinkChange } from "./linkChange.js";
import { resolvePreviouslyMergedDocRef } from "./resolvePreviouslyMergedDocRef.js";
import type { SaveState } from "./types.js";

/**
 * Handles the "merge" save case: merges the child activity's effective changes into the
 * parent activity's changelog, then clears the child's changelog.
 *
 * @see buildMergeChanges
 */
export function* handleMergeSave(
	params: DataProvider.SaveConfig,
	saveState: Extract<SaveState, { kind: "merge" }>
): SagaGenerator<void> {
	const childChanges = yield* buildMergeChanges(saveState);

	yield* put(
		RelationshipEngineActions.Commands.mergeChangelog({
			activityId: saveState.parentActivityId,
			childActivityId: saveState.activityId,
			changes: childChanges
		})
	);
	yield* call(finalizeSave, params, saveState.activityId);
}

/**
 * Builds the changelog entries to merge from the child activity into the parent.
 *
 * The child's drafting docRef may be the shared `NEW_INSTANCE_IDENTIFIER` constant rather than a
 * counter-assigned value; the remap below assigns a fresh one so sibling merges never collide.
 *
 * @see buildCondensedChanges
 * @see resolvePreviouslyMergedDocRef
 * @internal
 */
export function* buildMergeChanges(
	saveState: Extract<SaveState, { kind: "merge" }>
): SagaGenerator<Changelog.Change[]> {
	const parentContext = yield* select(ChangelogSelectors.parentActivityContext(saveState.activityId));
	const parentRootDocRef = parentContext?.rootDocRef;
	const parentDocumentGraph = parentContext?.documentGraph;
	const fullChangelog = yield* select(ChangelogSelectors.changelog(saveState.activityId));
	const inheritedSentinelLinkIds = parentRootDocRef
		? collectInheritedSentinelLinkIds(fullChangelog?.changes ?? [])
		: new Set<string>();

	const activity = yield* select(ActivitySelectors.activityById(saveState.activityId));
	const descriptor = activity?.descriptor;
	const draftingDocRef =
		descriptor?.instance && isDraftingDocRef(descriptor.instance) ? descriptor.instance : undefined;

	if (!descriptor || !draftingDocRef) {
		return restoreParentRootDocRefs(saveState.changes, parentRootDocRef, parentDocumentGraph, inheritedSentinelLinkIds);
	}

	const documentModelName = descriptor.model;

	if (!documentModelName) {
		throw new Error(`Model descriptor is required for drafting docRef saves (activity ${saveState.activityId})`);
	}

	const uniqueDocRef =
		resolvePreviouslyMergedDocRef({
			descriptor,
			draftingDocRef,
			changes: saveState.changes,
			activityChangelogChanges: fullChangelog?.changes ?? [],
			parentDocumentGraph,
			parentRootDocRef
		}) ?? nextDraftingDocRef(documentModelName);
	const latestDocument = yield* selectLatestDocument(saveState.activityId, draftingDocRef);
	const condensedChanges = buildCondensedChanges(saveState.changes, draftingDocRef, latestDocument, documentModelName);
	const withInstanceRemap = remapDocRefs(condensedChanges, draftingDocRef, uniqueDocRef);

	return restoreParentRootDocRefs(withInstanceRemap, parentRootDocRef, parentDocumentGraph, inheritedSentinelLinkIds);
}

function collectInheritedSentinelLinkIds(changes: readonly Changelog.Change[]): ReadonlySet<string> {
	const linkIds = new Set<string>();

	for (const change of changes) {
		if (isLinkChange(change) && change.inherited && referencesRootDocRef(change)) {
			linkIds.add(change.linkId);
		}
	}

	return linkIds;
}

function referencesRootDocRef(change: LinkChange): boolean {
	return change.linkRef.linkDescriptor.entities.some((e) => e.docRef === DocumentGraph.ROOT_DOC_REF);
}

// Must run after the drafting remap: the parent root can itself be NEW_INSTANCE_IDENTIFIER.
function restoreParentRootDocRefs(
	changes: readonly Changelog.Change[],
	parentRootDocRef: string | undefined,
	parentDocumentGraph: DocumentGraph | undefined,
	inheritedSentinelLinkIds: ReadonlySet<string>
): Changelog.Change[] {
	if (!parentRootDocRef) {
		return [...changes];
	}

	function qualifiesForRootRestore(linkId: string): boolean {
		return (
			inheritedSentinelLinkIds.has(linkId) ||
			(parentDocumentGraph?.links.byId[linkId]?.linkRef.linkDescriptor.entities.some(
				(e) => e.docRef === parentRootDocRef
			) ??
				false)
		);
	}

	return changes.map((change) =>
		isLinkChange(change) && qualifiesForRootRestore(change.linkId)
			? remapLinkEntityDocRef(change, DocumentGraph.ROOT_DOC_REF, parentRootDocRef)
			: change
	);
}

function remapLinkEntityDocRef<T extends LinkChange>(change: T, fromDocRef: string, toDocRef: string): T {
	const entities = change.linkRef.linkDescriptor.entities;
	const needsRemap = entities.some((e) => e.docRef === fromDocRef);

	if (!needsRemap) {
		return change;
	}

	return {
		...change,
		linkRef: {
			...change.linkRef,
			linkDescriptor: {
				...change.linkRef.linkDescriptor,
				entities: entities.map((e) => (e.docRef === fromDocRef ? { ...e, docRef: toDocRef } : e))
			}
		}
	};
}

/**
 * Selects the latest document for the new entity from the child activity's DocumentGraph state.
 */
function* selectLatestDocument(activityId: string, draftingDocRef: string): SagaGenerator<object> {
	const document = yield* select(DocumentSelectors.document(activityId, draftingDocRef));

	if (!document) {
		throw new Error(`Document missing from DocumentGraph for docRef "${draftingDocRef}" (activity ${activityId})`);
	}

	return document;
}

/**
 * Produces the condensed changelog for the create-flow case: a single `docAdded` with the
 * fully-populated document replaces the original `docAdded` + `docChanged` pair; other changes
 * pass through unchanged.
 */
function buildCondensedChanges(
	changes: readonly Changelog.Change[],
	newDocRef: string,
	latestDocument: object | undefined,
	documentModelName: string
): Changelog.Change[] {
	const nonDocChanges = changes.filter(
		(change) =>
			!(
				(Changelog.DocAdded.isInstance(change) || Changelog.DocChanged.isInstance(change)) &&
				change.docRef === newDocRef
			)
	);

	const originalDocAdded = changes.find(
		(change): change is Changelog.DocAdded => Changelog.DocAdded.isInstance(change) && change.docRef === newDocRef
	);

	if (originalDocAdded) {
		const condensedDocAdded: Changelog.DocAdded = {
			...originalDocAdded,
			document: latestDocument ?? originalDocAdded.document,
			documentModelName
		};

		return [condensedDocAdded, ...nonDocChanges];
	}

	if (!latestDocument) {
		return [...changes];
	}

	const fatDocAdded: Changelog.DocAdded = {
		kind: "docAdded",
		docRef: newDocRef,
		document: latestDocument,
		documentModelName
	};

	return [fatDocAdded, ...nonDocChanges];
}

/**
 * Remaps all occurrences of `originalDocRef` to `newDocRefValue` in the given changelog changes.
 * This covers `docAdded.docRef`, `docChanged.docRef`, and link entity docRefs.
 */
function remapDocRefs(
	changes: readonly Changelog.Change[],
	originalDocRef: string,
	newDocRefValue: string
): Changelog.Change[] {
	return changes.map(remapSingleChange);

	function remapSingleChange(change: Changelog.Change): Changelog.Change {
		if (Changelog.DocAdded.isInstance(change)) {
			if (change.docRef !== originalDocRef) {
				return change;
			}

			const remapped: Changelog.DocAdded = { ...change, docRef: newDocRefValue };

			return remapped;
		}

		if (Changelog.DocChanged.isInstance(change)) {
			if (change.docRef !== originalDocRef) {
				return change;
			}

			const remapped: Changelog.DocChanged = { ...change, docRef: newDocRefValue };

			return remapped;
		}

		if (isLinkChange(change)) {
			return remapLinkEntityDocRef(change, originalDocRef, newDocRefValue);
		}

		return change;
	}
}
