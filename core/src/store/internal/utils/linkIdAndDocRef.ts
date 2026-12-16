// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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
