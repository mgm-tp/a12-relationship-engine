// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import type { RelationshipEngineActions } from "../actions.js";
import { type RelationshipEngineUiState, RelationshipEngineUiState as REUiState } from "../state.js";

/**
 * Gets the relationship engine UI state from a data holder's slices.
 */
function getRelationshipEngineUiState(
	dataHolder: Activity.DataHolder | undefined
): RelationshipEngineUiState | undefined {
	if (!dataHolder?.slices) {
		return undefined;
	}

	const sliceValue = dataHolder.slices[REUiState.SLICE_KEY];

	if (sliceValue && typeof sliceValue === "object" && "dialog" in sliceValue) {
		return sliceValue as RelationshipEngineUiState;
	}

	return undefined;
}

/**
 * Updates the relationship engine UI state in a data holder's slices.
 * Returns a new data holder with updated slices.
 */
function setRelationshipEngineUiState(
	dataHolder: Activity.DataHolder,
	uiState: RelationshipEngineUiState
): Activity.DataHolder {
	return {
		...dataHolder,
		slices: {
			...dataHolder.slices,
			[REUiState.SLICE_KEY]: uiState
		}
	};
}

/**
 * Handles the setDialogState command.
 * Updates the dialog state in the default data holder's relationshipEngineUiState slice.
 */
export function handleSetDialogState(
	dataHolders: Activity.DataHolder[],
	action: Action<RelationshipEngineActions.Commands.SetDialogStatePayload>,
	defaultDataHolder: Activity.DataHolder | undefined
): Activity.DataHolder[] {
	if (!defaultDataHolder) {
		return dataHolders;
	}

	const { state } = action.payload;

	return dataHolders.map((dh) => {
		if (dh !== defaultDataHolder) {
			return dh;
		}

		const currentUiState = getRelationshipEngineUiState(dh);

		return setRelationshipEngineUiState(dh, {
			...currentUiState,
			dialog: state
		});
	});
}
