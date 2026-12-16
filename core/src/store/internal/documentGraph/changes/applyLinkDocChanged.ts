// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { ReferencedModel } from "@com.mgmtp.a12.client/client-core";

import { Changelog } from "../../state.js";
import type { DocumentGraph } from "../../state.js";
import { DocumentUtils } from "../../utils/documentUtils.js";
import { generateLinkDocDocRef } from "../../utils/linkDocRef.js";
import { linkLens } from "../lenses/documentGraphLenses.js";

import { findDocumentModel } from "./shared/findDocumentModel.js";

/** @internal */
export function applyLinkDocChanged(
	documentGraph: DocumentGraph,
	change: Changelog.LinkDocChanged,
	modelsInScene: ReferencedModel.Instance[]
): DocumentGraph {
	const existingLink = documentGraph.links.byId[change.linkId];

	if (!existingLink) {
		return documentGraph;
	}

	const linkDocRef = existingLink.linkDocRef ?? generateLinkDocDocRef(change.linkId);
	const existingLinkDocNode: DocumentGraph.Document | undefined = documentGraph.documents.byDocRef[linkDocRef];

	if (change.linkDocument) {
		return applyLinkDocumentReplacement(documentGraph, change, existingLink, linkDocRef);
	}

	if (!Changelog.LinkDocChanged.FieldPatch.isInstance(change)) {
		return documentGraph;
	}

	return applyLinkDocFieldPatch(documentGraph, change, modelsInScene, existingLink, linkDocRef, existingLinkDocNode);
}

function assembleLinkDocUpdate(
	documentGraph: DocumentGraph,
	linkId: string,
	existingLink: DocumentGraph.Link,
	linkDocRef: string,
	document: object,
	documentModelName: string
): DocumentGraph {
	const updatedLink: DocumentGraph.Link = { ...existingLink, linkDocRef };
	const updatedDocumentNode: DocumentGraph.Document = {
		docRef: linkDocRef,
		document,
		documentModelName,
		loadingState: "loaded"
	};

	return {
		...linkLens(linkId).set(updatedLink)(documentGraph),
		documents: {
			byDocRef: { ...documentGraph.documents.byDocRef, [linkDocRef]: updatedDocumentNode }
		}
	};
}

function applyLinkDocumentReplacement(
	documentGraph: DocumentGraph,
	change: Changelog.LinkDocChanged,
	existingLink: DocumentGraph.Link,
	linkDocRef: string
): DocumentGraph {
	const documentModelName = change.documentModelName;

	if (!documentModelName || !change.linkDocument) {
		return documentGraph;
	}

	return assembleLinkDocUpdate(
		documentGraph,
		change.linkId,
		existingLink,
		linkDocRef,
		change.linkDocument,
		documentModelName
	);
}

function applyLinkDocFieldPatch(
	documentGraph: DocumentGraph,
	change: Changelog.LinkDocChanged.FieldPatch,
	modelsInScene: ReferencedModel.Instance[],
	existingLink: DocumentGraph.Link,
	linkDocRef: string,
	existingLinkDocNode: DocumentGraph.Document | undefined
): DocumentGraph {
	const documentModelName =
		existingLinkDocNode && existingLinkDocNode.loadingState === "loaded"
			? existingLinkDocNode.documentModelName
			: change.documentModelName;
	const documentModel = findDocumentModel(modelsInScene, documentModelName);

	if (!documentModel) {
		return documentGraph;
	}

	const baseDocument: object =
		existingLinkDocNode && existingLinkDocNode.loadingState === "loaded" ? existingLinkDocNode.document : {};
	const updatedDocument = DocumentUtils.setField(baseDocument, change.path, change.value, documentModel);

	return assembleLinkDocUpdate(
		documentGraph,
		change.linkId,
		existingLink,
		linkDocRef,
		updatedDocument,
		documentModelName
	);
}
