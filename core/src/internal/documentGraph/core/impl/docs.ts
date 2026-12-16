// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module documentGraph/core
 * @experimental
 */
import type { GroupInstance } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { assertObject, assertCondition } from "../../../shared/assertion.js";
import type { DocumentGraph } from "../documentGraph.js";
import type { DgChange } from "../slices.js";
import type { DocRef, DeepReadonly } from "../utilityTypes.js";

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export function addDocument(
	document: GroupInstance,
	docRef: DocRef,
	documentModelName: string,
	dg: DeepReadonly<DocumentGraph>
): [DeepReadonly<DocumentGraph>, DgChange[]] {
	const newDg = setDocumentInDG(document, docRef, documentModelName, dg);
	const change: DgChange = {
		kind: "docAdded",
		docRef
	};

	return [newDg, [change]];
}

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export function changeDocument(
	document: GroupInstance,
	docRef: DocRef,
	dg: DeepReadonly<DocumentGraph>
): [DeepReadonly<DocumentGraph>, DgChange[]] {
	const currentDocument = dg.documents.byDocRef[docRef];
	assertObject(currentDocument, "The document must already exist in the document graph.");
	assertCondition(currentDocument.loadingState === "loaded", "The document must already be in loading state 'loaded'.");
	const newDg = setDocumentInDG(document, docRef, currentDocument.documentModelName, dg);
	const change: DgChange = {
		kind: "docChanged",
		docRef
	};

	return [newDg, [change]];
}

function setDocumentInDG(
	document: GroupInstance,
	docRef: DocRef,
	documentModelName: string,
	dg: DeepReadonly<DocumentGraph>
): DeepReadonly<DocumentGraph> {
	return {
		...dg,
		documents: {
			...dg.documents,
			byDocRef: {
				...dg.documents.byDocRef,
				[docRef]: {
					docRef,
					document,
					documentModelName,
					loadingState: "loaded"
				}
			}
		}
	};
}
