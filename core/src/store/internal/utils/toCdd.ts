/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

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
