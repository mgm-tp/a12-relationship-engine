// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { OverviewDecorationState, OverviewDecorationContext } from "./types.js";

/**
 * Clears header.labels on direct TableList selected overview models.
 *
 * These IDs are identified during P3. The runtime resolves their labels
 * at render time via useResolveRelationshipLabel; the extraction tool must
 * not pre-populate them.
 *
 * Runs as P4 sub-step 6, after populateDefaultLabels, so any label injected
 * by earlier steps (source fixture preservation, pane-label migration,
 * registry fallback, or default labels) is explicitly cleared.
 */
export function clearTableListDirectSelectedOverviewLabels(
	pipelineContext: OverviewDecorationContext,
	state: OverviewDecorationState
): void {
	for (const overviewId of pipelineContext.tableListDirectSelectedOverviewIds) {
		if (!state.has(overviewId)) {
			continue;
		}

		state.draftOM(overviewId, (draft) => {
			draft.header.labels = [];
		});
	}
}
