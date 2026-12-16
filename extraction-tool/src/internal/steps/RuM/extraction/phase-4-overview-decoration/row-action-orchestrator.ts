// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { OverviewModel } from "../../../../../models/overview-model.js";
import { EventName, DEFAULT_DROPDOWN_EDIT_LABEL } from "../constants.js";
import type { Mutable } from "../types.js";

import type { RowActionMigration, OverviewDecorationState, OverviewDecorationContext } from "./types.js";

/**
 * Orchestrates row action migration across all overview models.
 *
 * Groups rowActionMigrations by effective overview model ID and applies
 * the deduplicated actions to each overview via draftOM.
 *
 * Row actions are grouped by overviewId, deduplicated by actionType
 * (first writer wins for same action type), and applied to the overview's
 * rowActionGroup.actions array.
 *
 * @param pipelineContext - The aggregated pipeline context with row action migrations.
 * @param state - The extraction state to mutate via draftOM.
 */
export function orchestrateRowActions(
	pipelineContext: OverviewDecorationContext,
	state: OverviewDecorationState
): void {
	// Group row action migrations by overview model ID
	const grouped = new Map<string, RowActionMigration[]>();

	for (const migration of pipelineContext.rowActionMigrations) {
		const actions = grouped.get(migration.overviewModelId);

		if (actions) {
			actions.push(migration);
		} else {
			grouped.set(migration.overviewModelId, [migration]);
		}
	}

	// Apply deduplicated actions to each overview
	for (const [overviewId, actions] of grouped) {
		if (!state.has(overviewId)) {
			continue;
		}

		// Deduplicate by actionType: first writer wins
		const dedupedByAction = new Map<string, RowActionMigration>();

		for (const action of actions) {
			if (!dedupedByAction.has(action.actionType)) {
				dedupedByAction.set(action.actionType, action);
			}
		}

		state.draftOM(overviewId, (draft) => {
			const actionsArray = [...dedupedByAction.values()].map(createRowActionButton);

			if (!draft.content.rowActionGroup) {
				draft.content.rowActionGroup = {};
			}

			draft.content.rowActionGroup.actions = actionsArray;
		});
	}
}

function createRowActionButton(action: RowActionMigration): Mutable<OverviewModel.Button> {
	return {
		event: action.actionType,
		icon: { name: action.icon },
		...createAccessibleLabel(action.actionType),
		...createDestructiveFlag(action)
	};
}

function createAccessibleLabel(actionType: string): Pick<Mutable<OverviewModel.Button>, "label" | "labelHidden"> {
	switch (actionType) {
		case EventName.DeleteLink:
			return {
				label: [
					{ locale: "en", text: "Remove" },
					{ locale: "de", text: "Entfernen" }
				],
				labelHidden: true
			};
		case EventName.RestoreLink:
			return {
				label: [
					{ locale: "en", text: "Restore" },
					{ locale: "de", text: "Wiederherstellen" }
				],
				labelHidden: true
			};
		case EventName.EditLinkDocument:
			return {
				label: [...DEFAULT_DROPDOWN_EDIT_LABEL],
				labelHidden: true
			};
		default:
			return {};
	}
}

function createDestructiveFlag(action: RowActionMigration): Pick<Mutable<OverviewModel.Button>, "destructive"> {
	if (action.actionType === EventName.DeleteLink || action.destructive === undefined) {
		return {};
	}

	return { destructive: action.destructive };
}
