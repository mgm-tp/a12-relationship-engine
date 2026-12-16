// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { RowActivationMigration, OverviewDecorationState, OverviewDecorationContext } from "./types.js";

/**
 * Orchestrates row activation migration across all overview models.
 *
 * Groups rowActivationMigrations by overview model ID, applies first-writer-
 * wins deduplication, and writes the resulting activation to
 * content.rowActivation.
 *
 * CDM suppression is intentionally narrow: only `non_interactive`
 * activations are skipped for CDM forms. Event activations still apply.
 *
 * @param pipelineContext - The aggregated pipeline context with row activation migrations.
 * @param state - The extraction state to mutate via draftOM.
 */
export function orchestrateRowActivations(
	pipelineContext: OverviewDecorationContext,
	state: OverviewDecorationState
): void {
	const grouped = new Map<string, RowActivationMigration>();

	for (const migration of pipelineContext.rowActivationMigrations) {
		if (!grouped.has(migration.overviewModelId)) {
			grouped.set(migration.overviewModelId, migration);
		}
	}

	for (const [overviewId, migration] of grouped) {
		if (!state.has(overviewId)) {
			continue;
		}

		if (pipelineContext.isCdm && migration.activation.type === "non_interactive") {
			continue;
		}

		state.draftOM(overviewId, (draft) => {
			draft.content.rowActivation = migration.activation;
		});
	}
}
