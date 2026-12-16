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
import { CddSelectors } from "../../../../cdm/cdd/redux/selectors.js";
import { isSetCddInActivity } from "../../../../cdm/dataProvider/isCddActivity.js";
import type { Relationship as RelationshipClientApi } from "../../../relationship.js";
import { RelationshipSelectors } from "../../../selectors.js";

import { buildFormModelIndex, type FormModelIndex } from "./formModelLookup.js";
import { placeValidationEntries } from "./placeValidationEntries.js";
import { toCustomValidationEntryForElement } from "./toCustomValidationEntry.js";
import type { RelationshipServerError } from "./toRelationshipServerErrors.js";

/**
 * Legacy counterpart of the new architecture's `reportRelationshipServerErrors`.
 * @returns whether anything was shown; the caller keeps its own error handling when not.
 * @deprecated Use the new architecture instead.
 * @legacy
 * @internal
 */
export function* reportLegacyRelationshipServerErrors(
	activityId: string,
	errors: readonly RelationshipServerError[]
): SagaGenerator<boolean> {
	if (errors.length === 0) {
		return false;
	}

	const activity = yield* select(ActivitySelectors.activityById(activityId));

	if (!activity) {
		return false;
	}

	const cdd = yield* select(CddSelectors.cdd(activityId));

	// CDD not cached yet: nothing to place the error on; the caller's generic panel reports it.
	if (isSetCddInActivity(activity) && cdd === undefined) {
		return false;
	}

	const engineState = yield* select(formEngineStateOf(activity));
	const formModel = engineState?.models?.formModel;

	if (!formModel) {
		return false;
	}

	const bindings = yield* select(RelationshipSelectors.relationshipBindings({ activityId }));

	const index = buildFormModelIndex(formModel);
	const entries = resolveValidationEntries(index, bindings, errors);

	return yield* placeValidationEntries(activityId, entries);
}

// A CDM activity's default data holder is CDD-shaped; the adapter projects it into the {document} shape the Form Engine selectors read (see scdm_computations.ts).
function formEngineStateOf(activity: Activity): Selector<EngineState | undefined> {
	return (state) => FormEngineSelectors.engineState(activity.id)(cddActivityStateAdapter(activity)(state));
}

function resolveValidationEntries(
	index: FormModelIndex,
	bindings: readonly RelationshipClientApi.UiConfigurationBinding[],
	errors: readonly RelationshipServerError[]
): EngineStore.Validation.CustomEntry[] {
	return errors.flatMap((error) => resolveBindingEntries(index, bindings, error));
}

function resolveBindingEntries(
	index: FormModelIndex,
	bindings: readonly RelationshipClientApi.UiConfigurationBinding[],
	error: RelationshipServerError
): EngineStore.Validation.CustomEntry[] {
	const matchingBindings = bindings.filter((binding) => binding.details.relationshipName === error.relationshipName);

	return matchingBindings
		.map((binding) => toCustomValidationEntryForElement(index, binding.elementId, error))
		.filter((entry): entry is EngineStore.Validation.CustomEntry => entry !== undefined);
}
