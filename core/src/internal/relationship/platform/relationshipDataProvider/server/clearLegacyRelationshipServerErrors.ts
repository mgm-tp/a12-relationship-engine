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
 * @module relationship
 */

import { select, type SagaGenerator } from "typed-redux-saga";

import type { Activity, Selector } from "@com.mgmtp.a12.client/client-core";
import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import type { EngineState, EngineStore } from "@com.mgmtp.a12.formengine/formengine-core";
import { FormEngineSelectors } from "@com.mgmtp.a12.formengine/formengine-core";

import { cddActivityStateAdapter } from "../../../../cdm/cdd/redux/cddMiddlewareAdapterFactory.js";
import type { Relationship as RelationshipClientApi } from "../../../relationship.js";
import { RelationshipSelectors } from "../../../selectors.js";

import { buildFormModelIndex, type FormModelIndex } from "./formModelLookup.js";
import { putCustomMessageEntry } from "./placeValidationEntries.js";
import { toClearedCustomValidationEntryForElement } from "./toCustomValidationEntry.js";

/**
 * Legacy counterpart of the new architecture's `clearRelationshipServerErrors`.
 * @deprecated Use the new architecture instead.
 * @legacy
 * @internal
 */
export function* clearLegacyRelationshipServerErrors(
	activityId: string,
	relationshipName: string
): SagaGenerator<void> {
	const activity = yield* select(ActivitySelectors.activityById(activityId));

	if (!activity) {
		return;
	}

	const engineState = yield* select(formEngineStateOf(activity));
	const formModel = engineState?.models?.formModel;

	if (!formModel) {
		return;
	}

	const bindings = yield* select(RelationshipSelectors.relationshipBindings({ activityId }));
	const index = buildFormModelIndex(formModel);

	for (const entry of resolveClearedEntries(index, bindings, relationshipName)) {
		yield* putCustomMessageEntry(activityId, entry);
	}
}

// A CDM activity's default data holder is CDD-shaped; the adapter projects it into the {document} shape the Form Engine selectors read (see scdm_computations.ts).
function formEngineStateOf(activity: Activity): Selector<EngineState | undefined> {
	return (state) => FormEngineSelectors.engineState(activity.id)(cddActivityStateAdapter(activity)(state));
}

function resolveClearedEntries(
	index: FormModelIndex,
	bindings: readonly RelationshipClientApi.UiConfigurationBinding[],
	relationshipName: string
): EngineStore.Validation.CustomEntry[] {
	return bindings
		.filter((binding) => binding.details.relationshipName === relationshipName)
		.map((binding) => toClearedCustomValidationEntryForElement(index, binding.elementId))
		.filter((entry): entry is EngineStore.Validation.CustomEntry => entry !== undefined);
}
