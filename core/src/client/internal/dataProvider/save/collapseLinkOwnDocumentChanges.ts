// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import deepEqual from "fast-deep-equal";

import { NEW_INSTANCE_IDENTIFIER } from "@com.mgmtp.a12.client/client-core";
import { EntityInstancePath } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import type { DocumentGraph } from "../../../../store/index.js";
import { Changelog, isDraftingDocRef } from "../../../../store/index.js";

interface LinkOwnDocumentChangesQuery {
	readonly changes: readonly Changelog.Change[];
	readonly draftingLinkDocRefIndex: ReadonlyMap<string, DocumentGraph.Link>;
}

/** @internal */
export function collapseLinkOwnDocumentChanges({
	changes,
	draftingLinkDocRefIndex
}: LinkOwnDocumentChangesQuery): Changelog.Change[] {
	if (draftingLinkDocRefIndex.size === 0) {
		return [...changes];
	}

	const linkDocChangedByLinkId = groupLinkDocChangedByLinkId(changes);

	return changes.flatMap((change) => reconcileStrayDocChanged(change, linkDocChangedByLinkId, draftingLinkDocRefIndex));
}

function groupLinkDocChangedByLinkId(
	changes: readonly Changelog.Change[]
): ReadonlyMap<string, readonly Changelog.LinkDocChanged[]> {
	const byLinkId = new Map<string, Changelog.LinkDocChanged[]>();

	for (const change of changes) {
		if (!Changelog.LinkDocChanged.isInstance(change)) {
			continue;
		}

		const existing = byLinkId.get(change.linkId);

		if (existing) {
			existing.push(change);
		} else {
			byLinkId.set(change.linkId, [change]);
		}
	}

	return byLinkId;
}

/** @internal */
export function buildDraftingLinkDocRefIndex(
	childDocumentGraph: DocumentGraph | undefined,
	parentDocumentGraph: DocumentGraph | undefined
): ReadonlyMap<string, DocumentGraph.Link> {
	const index = new Map<string, DocumentGraph.Link>();

	// Parent before child, so the child's entry wins on a docRef collision.
	for (const graph of [parentDocumentGraph, childDocumentGraph]) {
		if (!graph) {
			continue;
		}

		for (const link of Object.values(graph.links.byId)) {
			if (isDraftingLinkOwnDocumentDocRef(link.linkDocRef)) {
				index.set(link.linkDocRef, link);
			}
		}
	}

	return index;
}

function isDraftingLinkOwnDocumentDocRef(linkDocRef: string | null | undefined): linkDocRef is string {
	return (
		linkDocRef !== null &&
		linkDocRef !== undefined &&
		linkDocRef !== NEW_INSTANCE_IDENTIFIER &&
		isDraftingDocRef(linkDocRef)
	);
}

function reconcileStrayDocChanged(
	change: Changelog.Change,
	linkDocChangedByLinkId: ReadonlyMap<string, readonly Changelog.LinkDocChanged[]>,
	linkByDocRef: ReadonlyMap<string, DocumentGraph.Link>
): Changelog.Change[] {
	if (!Changelog.DocChanged.isInstance(change)) {
		return [change];
	}

	const link = linkByDocRef.get(change.docRef);

	if (!link) {
		return [change];
	}

	const hasEquivalentLinkDocChanged = (linkDocChangedByLinkId.get(link.linkRef.id) ?? []).some((candidate) =>
		isEquivalentLinkDocChanged(candidate, change)
	);

	// Folded rather than dropped, because an entry with no equivalent is the only representation of that edit.
	return hasEquivalentLinkDocChanged ? [] : [foldIntoLinkDocChanged(change, link)];
}

function isEquivalentLinkDocChanged(candidate: Changelog.LinkDocChanged, strayChange: Changelog.DocChanged): boolean {
	if (Changelog.LinkDocChanged.DocumentReplacement.isInstance(candidate)) {
		return (
			Changelog.DocChanged.DocumentReplacement.isInstance(strayChange) &&
			deepEqual(candidate.linkDocument, strayChange.document)
		);
	}

	return (
		Changelog.DocChanged.FieldPatch.isInstance(strayChange) &&
		EntityInstancePath.equals(candidate.path, strayChange.path) &&
		deepEqual(candidate.value, strayChange.value)
	);
}

function foldIntoLinkDocChanged(change: Changelog.DocChanged, link: DocumentGraph.Link): Changelog.LinkDocChanged {
	if (Changelog.DocChanged.DocumentReplacement.isInstance(change)) {
		return {
			kind: "linkDocChanged",
			linkId: link.linkRef.id,
			linkRef: link.linkRef,
			...(change.inherited !== undefined ? { inherited: change.inherited } : {}),
			documentModelName: change.documentModelName,
			linkDocument: change.document
		};
	}

	return {
		kind: "linkDocChanged",
		linkId: link.linkRef.id,
		linkRef: link.linkRef,
		...(change.inherited !== undefined ? { inherited: change.inherited } : {}),
		documentModelName: change.documentModelName,
		path: change.path,
		value: change.value
	};
}
