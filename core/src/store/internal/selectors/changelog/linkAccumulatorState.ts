// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { Changelog } from "../../state.js";

/** @internal */
export interface IndexedChange<C> {
	readonly change: C;
	readonly index: number;
}

/** @internal */
export interface LinkChangeAccumulator {
	entries: Array<{
		readonly change: Changelog.LinkAdded | Changelog.LinkDeleted | Changelog.LinkDocChanged;
		readonly index: number;
	}>;
}

/**
 * Net effective state of a single link's accumulated changelog entries, folded one entry at a time by
 * {@link stepLinkAccumulatorState}.
 * @internal
 */
export type LinkAccumulatorState =
	| { readonly kind: "empty" }
	| { readonly kind: "modifiedOnly"; readonly entry: IndexedChange<Changelog.LinkDocChanged> }
	| {
			readonly kind: "added";
			readonly entry: IndexedChange<Changelog.LinkAdded>;
			readonly modification?: IndexedChange<Changelog.LinkDocChanged>;
			readonly hasEverAdded: true;
	  }
	| {
			readonly kind: "deleted";
			readonly entry: IndexedChange<Changelog.LinkDeleted>;
			readonly hasEverAdded: boolean;
			readonly pendingModification?: IndexedChange<Changelog.LinkDocChanged>;
	  }
	| { readonly kind: "restored"; readonly modification?: IndexedChange<Changelog.LinkDocChanged> };

/** @internal */
export function foldLinkAccumulatorState(accumulator: LinkChangeAccumulator): LinkAccumulatorState {
	return accumulator.entries.reduce<LinkAccumulatorState>(stepLinkAccumulatorState, { kind: "empty" });
}

function stepLinkAccumulatorState(
	state: LinkAccumulatorState,
	entry: IndexedChange<Changelog.LinkAdded | Changelog.LinkDeleted | Changelog.LinkDocChanged>
): LinkAccumulatorState {
	if (Changelog.LinkAdded.isInstance(entry.change)) {
		if (state.kind === "restored") {
			return state;
		}

		if (state.kind === "deleted" && !state.hasEverAdded) {
			return { kind: "restored", modification: state.pendingModification };
		}

		return {
			kind: "added",
			entry: entry as IndexedChange<Changelog.LinkAdded>,
			hasEverAdded: true
		};
	}

	if (Changelog.LinkDeleted.isInstance(entry.change)) {
		return {
			kind: "deleted",
			entry: entry as IndexedChange<Changelog.LinkDeleted>,
			hasEverAdded: state.kind === "added" || (state.kind === "deleted" && state.hasEverAdded),
			pendingModification: pendingModificationBeforeDeletion(state)
		};
	}

	// linkDocChanged: folds into a preceding addition, is a no-op after a deletion (the link no longer
	// exists), or, on an untouched or restored link, is tracked standalone via "modifiedOnly".
	const modificationEntry = entry as IndexedChange<Changelog.LinkDocChanged>;

	if (state.kind === "added") {
		return { ...state, modification: modificationEntry };
	}

	if (state.kind === "deleted") {
		return state;
	}

	return { kind: "modifiedOnly", entry: modificationEntry };
}

function pendingModificationBeforeDeletion(
	state: LinkAccumulatorState
): IndexedChange<Changelog.LinkDocChanged> | undefined {
	switch (state.kind) {
		case "modifiedOnly":
			return state.entry;
		case "restored":
			return state.modification;
		case "deleted":
			return state.pendingModification;
		case "empty":
		case "added":
			return undefined;
	}
}
