// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { type DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

import { createDG, type DgChangeLogSlice, type DgSlice } from "../../documentGraph/core/index.js";
import * as DocOps from "../../documentGraph/core/impl/docs.js";
import { addDocument } from "../../documentGraph/core/reducers.js";

import { toCdd } from "../cdd/core/adapter/toCdd.js";
import { type CddState } from "../cdd/core/cddState.js";
import { newCddState } from "../cdd/core/impl/cddStateImpl.js";
import { CDD_DOC_REF } from "../cdmCommons/cddTechnical.js";

/**
 * Data structure for the data of a cdm activity consisting of the document graph,
 * the changelog and the cdd state
 *
 * @experimental
 * @internal
 */
export type CdmData = DgSlice & DgChangeLogSlice & { cddState: CddState };

/**
 * Creates empty CdmData.
 *
 * This has a dg containing the 'cddDocument' and an empty root document, a
 * change log containing only the changes for adding the initial documents and a
 * cddState based on the initial dg.
 *
 * @internal
 */
export function createEmptyCdmData(
	cdm: DocumentModel,
	rootDocumentModelName: string,
	rootDocumentReference: string
): CdmData {
	// initialize empty dg and add the always present cdd document
	const [initialDg] = DocOps.addDocument({}, CDD_DOC_REF, cdm.header.id, createDG());

	// add empty initial root doc to initial dg
	const { documentGraph, changeLog } = addDocument(
		{
			documentGraph: initialDg,
			changeLog: { changes: [], changeCounter: 0 }
		},
		{
			document: {},
			documentModelName: rootDocumentModelName,
			elementRef: rootDocumentReference
		}
	);

	const cddState: CddState = {
		...newCddState(rootDocumentReference, cdm),
		cachedCdd: {
			cdd: toCdd(documentGraph, rootDocumentReference, cdm.content.modelRoot)
		}
	};

	return {
		documentGraph,
		changeLog,
		cddState
	};
}
