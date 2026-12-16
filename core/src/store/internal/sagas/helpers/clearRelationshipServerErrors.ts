// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module store
 */

import { select, type SagaGenerator } from "typed-redux-saga";

import { ModelSelectors } from "../../selectors/model.js";
import { buildFormModelIndex } from "../../utils/formModelLookup.js";
import { findUiModelIdsForRelationship, toClearedCustomValidationEntry } from "../../utils/toCustomValidationEntry.js";

import { putCustomMessageEntry } from "./placeValidationEntries.js";
import { selectFormModel } from "./selectFormModel.js";

/**
 * The Form Engine never clears custom entries by itself, so the entries stay until the
 * relationship changes again or a Full Validation wipes them.
 * @internal
 */
export function* clearRelationshipServerErrors(activityId: string, relationshipName: string): SagaGenerator<void> {
	const formModel = yield* selectFormModel(activityId);

	if (!formModel) {
		return;
	}

	const uiModels = yield* select(ModelSelectors.uiModels(activityId));
	const index = buildFormModelIndex(formModel);

	for (const uiModelId of findUiModelIdsForRelationship(uiModels, relationshipName)) {
		const entry = toClearedCustomValidationEntry(index, uiModelId);

		if (entry !== undefined) {
			yield* putCustomMessageEntry(activityId, entry);
		}
	}
}
