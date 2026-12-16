// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { ReferencedModel } from "@com.mgmtp.a12.client/client-core";

import { Changelog } from "../../state.js";
import type { DocumentGraph } from "../../state.js";
import { DocumentUtils } from "../../utils/documentUtils.js";
import { documentLens } from "../lenses/documentGraphLenses.js";

import { findDocumentModel } from "./shared/findDocumentModel.js";

/** @internal */
export function applyDocChanged(
	documentGraph: DocumentGraph,
	change: Changelog.DocChanged,
	modelsInScene: ReferencedModel.Instance[]
): DocumentGraph {
	const existingDocument = documentGraph.documents.byDocRef[change.docRef];

	if (!existingDocument || existingDocument.loadingState !== "loaded") {
		return documentGraph;
	}

	const documentModel = findDocumentModel(modelsInScene, change.documentModelName);

	if (!documentModel) {
		return documentGraph;
	}

	if (change.document !== undefined) {
		const updatedDocumentNode: DocumentGraph.Document = { ...existingDocument, document: change.document };

		return documentLens(change.docRef).set(updatedDocumentNode)(documentGraph);
	}

	if (!Changelog.DocChanged.FieldPatch.isInstance(change)) {
		return documentGraph;
	}

	const updatedDocumentBody = DocumentUtils.setField(
		existingDocument.document,
		change.path,
		change.value,
		documentModel
	);

	const updatedDocumentNode: DocumentGraph.Document = { ...existingDocument, document: updatedDocumentBody };

	return documentLens(change.docRef).set(updatedDocumentNode)(documentGraph);
}
