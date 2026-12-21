// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/cdmCommons
 * @experimental
 */

import { type GroupInstance } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

import { type DocumentGraph } from "../../documentGraph/core/documentGraph.js";
import { type DeepReadonly } from "../../documentGraph/core/utilityTypes.js";
import { A12InternalConstants } from "../../shared/constants.js";

export const T_DOC_REF = "t_docRef";
export const TARGET_GROUPNAME = A12InternalConstants.TARGET_GROUP_NAME;
export const LINKDOC_GROUPNAME = A12InternalConstants.RELATIONSHIP_GROUP_NAME;
export const LINK_ID = "meta-link-id";

/**
 * Constant identifier for the first, always existing dgDocument of the dg
 * that holds all values that belong to the CDM (and not specific documents)
 */
export const CDD_DOC_REF = "cddDocument/0";

export function getCddDoc(dg: DeepReadonly<DocumentGraph>): GroupInstance {
	const cddDoc = dg.documents.byDocRef[CDD_DOC_REF];

	// will always exist as "loaded"
	return cddDoc.loadingState === "loaded" ? cddDoc.document : {};
}
