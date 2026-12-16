// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { DocumentGraph, type Changelog } from "../../state.js";
import { documentLens } from "../lenses/documentGraphLenses.js";

/** @internal */
export function applyCdmRootComputed(documentGraph: DocumentGraph, change: Changelog.CdmRootComputed): DocumentGraph {
	const rootDocumentNode: DocumentGraph.Document = {
		docRef: DocumentGraph.ROOT_DOC_REF,
		document: change.document,
		documentModelName: change.documentModelName,
		loadingState: "loaded"
	};

	return documentLens(DocumentGraph.ROOT_DOC_REF).set(rootDocumentNode)(documentGraph);
}
