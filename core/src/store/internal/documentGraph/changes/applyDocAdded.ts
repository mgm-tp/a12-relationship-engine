// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Changelog, DocumentGraph } from "../../state.js";
import { documentLens } from "../lenses/documentGraphLenses.js";

/** @internal */
export function applyDocAdded(documentGraph: DocumentGraph, change: Changelog.DocAdded): DocumentGraph {
	const newDocumentNode: DocumentGraph.Document = {
		docRef: change.docRef,
		document: change.document,
		documentModelName: change.documentModelName,
		loadingState: "loaded"
	};

	return documentLens(change.docRef).set(newDocumentNode)(documentGraph);
}
