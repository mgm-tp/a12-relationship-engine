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

import type { DocumentGraph } from "../../state.js";
import { isLoadedDocument } from "../documentGraph/utils.js";

/**
 * @internal
 * True when `docRef` identifies a loaded document whose docRef or extracted `groupRef` (from
 * `__meta.groupRef` or a top-level `groupRef` field) equals `groupRef`. Shared anchor-matching logic
 * used by both the groupRef lookup (Strategy 1) and the link-scan disambiguation tiers (Strategy 3).
 */
export function matchesGroupRef(documentGraph: DocumentGraph, docRef: string, groupRef: string): boolean {
	const entry = documentGraph.documents.byDocRef[docRef];

	if (!entry || !isLoadedDocument(entry)) {
		return false;
	}

	if (entry.docRef.includes(groupRef)) {
		return true;
	}

	return extractGroupRef(entry.document) === groupRef;
}

function extractGroupRef(document: unknown): string | undefined {
	if (typeof document !== "object" || document === null) {
		return undefined;
	}

	const meta = (document as { __meta?: unknown }).__meta;

	if (meta && typeof meta === "object") {
		const groupRef = (meta as { groupRef?: unknown }).groupRef;

		if (typeof groupRef === "string" && groupRef.length > 0) {
			return groupRef;
		}
	}

	const directGroupRef = (document as { groupRef?: unknown }).groupRef;

	if (typeof directGroupRef === "string" && directGroupRef.length > 0) {
		return directGroupRef;
	}

	return undefined;
}
