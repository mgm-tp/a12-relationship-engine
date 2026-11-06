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

/**
 * Utilities for generating and detecting drafting IDs (link IDs and doc refs)
 * used as placeholders before server-side persistence assigns real IDs.
 *
 * Ids are generated from module-level counters rather than scanned from any changelog, so they are
 * unique by construction — including across sibling child activities whose own changelogs are
 * still empty at generation time (see `resetDraftingIdCountersForTests`).
 *
 * - Link IDs:  `__NEW__/<relationshipModel>/<n>`
 * - Doc refs:  `<modelName>_NEW_<n>`
 */
import { NEW_INSTANCE_IDENTIFIER } from "@com.mgmtp.a12.client/client-core";

let nextLinkIdCounter = 1;
let nextDocRefCounter = 1;

/**
 * Generates a unique drafting link id of the form `__NEW__/<relationshipModel>/<n>`.
 *
 * Ids are wiped on persist (`finalizeSave.ts`) and never replayed, so cross-invocation counter
 * state can never leak into persisted data.
 * @internal
 */
export function nextDraftingLinkId(relationshipModel: string): string {
	return `__NEW__/${relationshipModel}/${nextLinkIdCounter++}`;
}

/**
 * Generates a unique drafting doc ref of the form `<baseName>_NEW_<n>`.
 * @internal
 */
export function nextDraftingDocRef(baseName: string): string {
	return `${baseName}_NEW_${nextDocRefCounter++}`;
}

/**
 * Resets the module-level drafting-id counters to their initial values.
 *
 * Test-only. Wired into the shared vitest setup (`core/vitest.setup.ts`) so every test starts
 * from a deterministic counter under the `isolate: false` worker pool, where module state
 * otherwise persists across test files.
 * @internal
 */
export function resetDraftingIdCountersForTests(): void {
	nextLinkIdCounter = 1;
	nextDocRefCounter = 1;
}

/**
 * Returns `true` if the given docRef is a drafting placeholder (not yet persisted).
 * @internal
 */
export function isDraftingDocRef(docRef: string): boolean {
	return docRef.includes("_NEW_") || docRef.includes(NEW_INSTANCE_IDENTIFIER);
}

/**
 * Extracts the model name from a drafting doc ref of the form `<modelName>_NEW_<n>`.
 * Returns `undefined` if the docRef is not a drafting doc ref.
 * @internal
 */
export function modelNameFromDraftingDocRef(docRef: string): string | undefined {
	const suffixIndex = docRef.indexOf("_NEW_");

	return suffixIndex > 0 ? docRef.substring(0, suffixIndex) : undefined;
}
