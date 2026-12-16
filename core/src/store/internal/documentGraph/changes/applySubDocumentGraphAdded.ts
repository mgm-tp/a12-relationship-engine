// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { DocumentGraph, type Changelog } from "../../state.js";
import { byIdLens, byDocRefLens, linkIdsByDocIdLens } from "../lenses/documentGraphLenses.js";
import { pipe } from "../lenses/lensUtils.js";

/** @internal */
export function applySubDocumentGraphAdded(
	documentGraph: DocumentGraph,
	change: Changelog.SubDocumentGraphAdded
): DocumentGraph {
	const mergedByDocRef = mergeDocumentsExcludingRoot(documentGraph.documents.byDocRef, change.documents);
	const mergedLinksById = mergeLinks(documentGraph.links.byId, change.links);
	const rebuiltLinkIdsByDocId = rebuildLinkIdsByDocId(mergedLinksById);

	return pipe(
		documentGraph,
		byDocRefLens.set(mergedByDocRef),
		byIdLens.set(mergedLinksById),
		linkIdsByDocIdLens.set(rebuiltLinkIdsByDocId)
	);
}

function mergeDocumentsExcludingRoot(
	existing: Readonly<Record<string, DocumentGraph.Document>>,
	incoming: Readonly<Record<string, DocumentGraph.Document>>
): Record<string, DocumentGraph.Document> {
	const merged: Record<string, DocumentGraph.Document> = { ...existing };

	for (const [docRef, document] of Object.entries(incoming)) {
		if (docRef === DocumentGraph.ROOT_DOC_REF) {
			continue;
		}

		merged[docRef] = document;
	}

	return merged;
}

function mergeLinks(
	existing: DocumentGraph.LinksById,
	incoming: ReadonlyArray<DocumentGraph.Link>
): DocumentGraph.LinksById {
	const merged: DocumentGraph.LinksById = { ...existing };

	for (const incomingLink of incoming) {
		const linkId = incomingLink.linkRef.id;
		const existingLink = merged[linkId];

		if (!existingLink) {
			merged[linkId] = incomingLink;
			continue;
		}

		merged[linkId] = {
			linkRef: incomingLink.linkRef,
			linkDocRef: incomingLink.linkDocRef ?? existingLink.linkDocRef
		};
	}

	return merged;
}

function rebuildLinkIdsByDocId(linksById: DocumentGraph.LinksById): { [docId: string]: string[] | undefined } {
	const linkIdsByDocId: { [docId: string]: string[] | undefined } = {};

	for (const link of Object.values(linksById)) {
		const [firstEntity, secondEntity] = link.linkRef.linkDescriptor.entities;
		appendLinkId(linkIdsByDocId, firstEntity?.docRef, link.linkRef.id);
		appendLinkId(linkIdsByDocId, secondEntity?.docRef, link.linkRef.id);
	}

	return linkIdsByDocId;
}

function appendLinkId(
	linkIdsByDocId: { [docId: string]: string[] | undefined },
	docRef: string | undefined,
	linkId: string
): void {
	if (!docRef) {
		return;
	}

	linkIdsByDocId[docRef] = (linkIdsByDocId[docRef] ?? []).concat(linkId);
}
