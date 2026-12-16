// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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
