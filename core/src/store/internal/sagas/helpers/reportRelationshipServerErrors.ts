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

import type { EngineStore } from "@com.mgmtp.a12.formengine/formengine-core";

import type { RelationshipUiModel } from "../../../../models/index.js";
import { ModelSelectors } from "../../selectors/model.js";
import { buildFormModelIndex, type FormModelIndex } from "../../utils/formModelLookup.js";
import {
	findUiModelIdsForRelationship,
	toCustomValidationEntry,
	type RelationshipServerMessage
} from "../../utils/toCustomValidationEntry.js";

import { placeValidationEntries } from "./placeValidationEntries.js";
import { selectFormModel } from "./selectFormModel.js";

/**
 * A relationship error as reported by the server, before the Relationship UI Model that
 * displays it has been resolved.
 * @internal
 */
export type RelationshipServerError = Omit<RelationshipServerMessage, "uiModelId"> & {
	readonly relationshipName: string;
};

/**
 * @returns whether anything was shown; a caller that swallows the original error must fall
 * back to its own handling when this is `false`.
 * @internal
 */
export function* reportRelationshipServerErrors(
	activityId: string,
	errors: readonly RelationshipServerError[]
): SagaGenerator<boolean> {
	if (errors.length === 0) {
		return false;
	}

	const formModel = yield* selectFormModel(activityId);

	if (!formModel) {
		return false;
	}

	const uiModels = yield* select(ModelSelectors.uiModels(activityId));
	const index = buildFormModelIndex(formModel);
	const entries = resolveValidationEntries(index, uiModels, errors);

	return yield* placeValidationEntries(activityId, entries);
}

function resolveValidationEntries(
	index: FormModelIndex,
	uiModels: readonly RelationshipUiModel[],
	errors: readonly RelationshipServerError[]
): EngineStore.Validation.CustomEntry[] {
	const entries: EngineStore.Validation.CustomEntry[] = [];

	for (const error of errors) {
		for (const uiModelId of findUiModelIdsForRelationship(uiModels, error.relationshipName)) {
			const entry = toCustomValidationEntry(index, { ...error, uiModelId });

			if (entry !== undefined) {
				entries.push(entry);
			}
		}
	}

	return entries;
}
