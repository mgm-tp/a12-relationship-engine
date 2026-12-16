// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

// eslint-disable-next-line no-restricted-imports
import { toCdd as legacyToCdd } from "../../../internal/cdm/cdd/core/adapter/toCdd.js";
import type { DocumentGraph } from "../../index.js";

/**
 * @internal
 * TODO: Once the legacy arch is gone, we shall need to have a proper toCdd implementation here
 */
export function toCdd(documentGraph: DocumentGraph, rootDocRef: string, rootGroup: DocumentModel.Group): object {
	// This function converts a DocumentGraph and a root document reference into a CDD object.
	// It builds the CDD by traversing the document graph and embedding relationships as needed.
	// The resulting CDD is a deep read-only object that represents the structure and relationships defined by the CDM.
	// The CDD object can be consumed as a standard A12 document e.g.: execute validation/computation or directly edit via the Form Engine.
	return legacyToCdd(documentGraph as any, rootDocRef, rootGroup);
}
