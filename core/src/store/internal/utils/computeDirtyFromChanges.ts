// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { Changelog } from "../state.js";

/**
 * Whether the user made `change`. The four kinds below reach the changelog without anyone editing
 * the form: they still merge and persist, they just leave `dirty` alone.
 *
 * Single source of the rule for `addChangeLog.ts`, `changelogCheckpoint.ts` and
 * `mergeChangelog.ts`; see `internal-changelog-document-graph.adoc`.
 * @internal
 */
export function marksActivityDirty(change: Changelog.Change): boolean {
	return (
		!Changelog.CdmRootComputed.isInstance(change) &&
		!Changelog.SubDocumentGraphAdded.isInstance(change) &&
		!Changelog.isInherited(change) &&
		!Changelog.isComputed(change)
	);
}

/** Whether `changes` holds at least one real user change. @see marksActivityDirty @internal */
export function computeDirtyFromChanges(changes: readonly Changelog.Change[]): boolean {
	return changes.some(marksActivityDirty);
}
