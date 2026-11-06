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
