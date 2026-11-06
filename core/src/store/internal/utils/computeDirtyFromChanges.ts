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

import { Changelog } from "../state.js";

/**
 * Whether `changes` contains a real user change per the rule documented at
 * `internal-changelog-document-graph.adoc` (~line 52): `cdmRootComputed` and
 * `subDocumentGraphAdded` are internal caches, and `inherited` entries alone never mark an
 * activity dirty. Shared by `changelogCheckpoint.ts` and `mergeChangelog.ts` so the two reducers
 * cannot re-diverge on this rule.
 * @internal
 */
export function computeDirtyFromChanges(changes: readonly Changelog.Change[]): boolean {
	return changes.some(
		(change) =>
			!Changelog.CdmRootComputed.isInstance(change) &&
			!Changelog.SubDocumentGraphAdded.isInstance(change) &&
			!isInherited(change)
	);
}

/** Whether the change carries `inherited: true`. Only the 5 safe kinds have this optional field. */
function isInherited(change: Changelog.Change): boolean {
	if (
		Changelog.LinkAdded.isInstance(change) ||
		Changelog.LinkDeleted.isInstance(change) ||
		Changelog.LinkDocChanged.isInstance(change) ||
		Changelog.DocAdded.isInstance(change) ||
		Changelog.DocChanged.isInstance(change)
	) {
		return change.inherited === true;
	}

	return false;
}
