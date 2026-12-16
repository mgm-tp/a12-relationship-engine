// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { ReferencedModel } from "@com.mgmtp.a12.client/client-core";
import type { ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { Changelog, DocumentGraph } from "../../state.js";
import { generateLinkDocDocRef } from "../../utils/linkDocRef.js";
import { byIdLens, byDocRefLens, linkIdsByDocIdLens } from "../lenses/documentGraphLenses.js";
import { pipe } from "../lenses/lensUtils.js";

import { getLinkDocumentModelNameFromGraph } from "./shared/getLinkDocumentModelNameFromGraph.js";

/** @internal */
export function applyLinkAdded(
	documentGraph: DocumentGraph,
	change: Changelog.LinkAdded,
	_modelsInScene: ReferencedModel.Instance[],
	modelGraph?: ModelGraph
): DocumentGraph {
	const { linkId, linkDocument, linkRef } = change;

	const docRefs = collectInvolvedDocRefs(change);
	const existingLink = documentGraph.links.byId[linkId];
	const linkDocRef = resolveLinkDocRef(linkId, linkDocument, existingLink);
	const newLink = createOrUpdateLink(change, linkDocRef, existingLink);

	const updatedLinkIdsByDocId = appendLinkIdToInvolvedDocs(documentGraph.links.linkIdsByDocId, docRefs, linkId);

	let updatedByDocRef = ensurePlaceholderDocumentNodes(documentGraph.documents.byDocRef, docRefs);

	if (linkDocument && linkDocRef) {
		const linkDocumentModelName = resolveLinkDocumentModelName(
			updatedByDocRef,
			linkDocRef,
			linkRef.linkDescriptor.relationshipModel,
			modelGraph
		);

		if (!linkDocumentModelName) {
			return documentGraph;
		}

		updatedByDocRef = {
			...updatedByDocRef,
			[linkDocRef]: {
				docRef: linkDocRef,
				document: linkDocument,
				documentModelName: linkDocumentModelName,
				loadingState: "loaded"
			}
		};
	}

	return assembleGraph(documentGraph, linkId, newLink, updatedLinkIdsByDocId, updatedByDocRef);
}

function collectInvolvedDocRefs(change: Changelog.LinkAdded): string[] {
	return change.linkRef.linkDescriptor.entities
		.map((entity) => entity.docRef)
		.filter((docRef): docRef is string => !!docRef);
}

function resolveLinkDocRef(
	linkId: string,
	linkDocument: object | undefined,
	existingLink: DocumentGraph.Link | undefined
): string | null | undefined {
	return existingLink?.linkDocRef ?? (linkDocument ? generateLinkDocDocRef(linkId) : undefined);
}

function createOrUpdateLink(
	change: Changelog.LinkAdded,
	linkDocRef: string | null | undefined,
	_existingLink: DocumentGraph.Link | undefined
): DocumentGraph.Link {
	return {
		linkRef: change.linkRef,
		...(linkDocRef !== undefined ? { linkDocRef } : {})
	};
}

function appendLinkIdToInvolvedDocs(
	linkIdsByDocId: { [docId: string]: string[] | undefined },
	docRefs: string[],
	linkId: string
): { [docId: string]: string[] | undefined } {
	const updated = { ...linkIdsByDocId };

	for (const docRef of docRefs) {
		const list = updated[docRef] ? [...updated[docRef]] : [];

		if (!list.includes(linkId)) {
			list.push(linkId);
		}

		updated[docRef] = list;
	}

	return updated;
}

function ensurePlaceholderDocumentNodes(
	byDocRef: Record<string, DocumentGraph.Document>,
	docRefs: string[]
): Record<string, DocumentGraph.Document> {
	const updated = { ...byDocRef };

	for (const docRef of docRefs) {
		if (!updated[docRef]) {
			updated[docRef] = { docRef, loadingState: "missing" };
		}
	}

	return updated;
}

function resolveLinkDocumentModelName(
	byDocRef: Record<string, DocumentGraph.Document>,
	linkDocRef: string,
	relationshipModelId: string,
	modelGraph: ModelGraph | undefined
): string | undefined {
	const existingNode = byDocRef[linkDocRef];

	if (existingNode && existingNode.loadingState === "loaded") {
		return existingNode.documentModelName;
	}

	return getLinkDocumentModelNameFromGraph(relationshipModelId, modelGraph);
}

function assembleGraph(
	documentGraph: DocumentGraph,
	linkId: string,
	newLink: DocumentGraph.Link,
	updatedLinkIdsByDocId: { [docId: string]: string[] | undefined },
	updatedByDocRef: Record<string, DocumentGraph.Document>
): DocumentGraph {
	return pipe(
		documentGraph,
		byDocRefLens.set(updatedByDocRef),
		byIdLens.set({ ...documentGraph.links.byId, [linkId]: newLink }),
		linkIdsByDocIdLens.set(updatedLinkIdsByDocId)
	);
}
