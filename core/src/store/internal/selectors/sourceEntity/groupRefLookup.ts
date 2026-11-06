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
import { isReachableFromRoot } from "../documentGraph/reachability.js";
import { isLoadedDocument } from "../documentGraph/utils.js";

import { matchesGroupRef } from "./groupRefMatch.js";

/**
 * @internal
 * Finds a docRef in the document graph matching `groupRef`, preferring `preferred` if among matches.
 * A single match is always unambiguous and returned as-is. With 2+ matches and no `preferred`, an
 * `ancestorDocRef` narrows candidates to those reachable from it; if more than one candidate still
 * remains (or no `ancestorDocRef` is given), returns `undefined` rather than arbitrarily picking one —
 * disambiguation is left to a more specific strategy (e.g. `linkScan.ts`'s tiered strategies).
 */
export function findDocRefByGroupRef(
	documentGraph: DocumentGraph,
	groupRef: string,
	preferred?: string,
	ancestorDocRef?: string
): string | undefined {
	const matches = collectGroupRefMatches(documentGraph, groupRef);

	if (matches.length === 0) {
		return undefined;
	}

	if (matches.length === 1) {
		return matches[0];
	}

	if (preferred && matches.includes(preferred)) {
		return preferred;
	}

	if (!ancestorDocRef) {
		return undefined;
	}

	const reachableMatches = matches.filter((candidate) => isReachableFromRoot(documentGraph, ancestorDocRef, candidate));

	return reachableMatches.length === 1 ? reachableMatches[0] : undefined;
}

function collectGroupRefMatches(documentGraph: DocumentGraph, groupRef: string): string[] {
	const matches: string[] = [];

	for (const entry of Object.values(documentGraph.documents.byDocRef)) {
		if (isLoadedDocument(entry) && matchesGroupRef(documentGraph, entry.docRef, groupRef)) {
			matches.push(entry.docRef);
		}
	}

	return matches;
}
