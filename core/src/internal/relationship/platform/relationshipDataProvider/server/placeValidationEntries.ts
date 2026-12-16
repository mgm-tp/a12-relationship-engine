// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

import { put, type SagaGenerator } from "typed-redux-saga";

import type { EngineStore } from "@com.mgmtp.a12.formengine/formengine-core";
import { Commands as FormEngineCommands, FormEngineActions } from "@com.mgmtp.a12.formengine/formengine-core";

/**
 * @returns whether any entry was placed; callers that swallow the original error on the
 * assumption that it became visible must fall back to their own error handling when this
 * is `false`.
 * @internal
 */
export function* placeValidationEntries(
	activityId: string,
	entries: readonly EngineStore.Validation.CustomEntry[]
): SagaGenerator<boolean> {
	if (entries.length === 0) {
		return false;
	}

	for (const entry of entries) {
		yield* putCustomMessageEntry(activityId, entry);
	}

	yield* put(
		FormEngineActions.command({
			activityId,
			engineEvent: FormEngineCommands.CorrectionMode.setValidationBarState({ validationBar: { visible: true } })
		})
	);
	yield* put(
		FormEngineActions.command({ activityId, engineEvent: FormEngineCommands.CorrectionMode.focusValidationBar() })
	);

	return true;
}

/** @internal */
export function* putCustomMessageEntry(
	activityId: string,
	entry: EngineStore.Validation.CustomEntry
): SagaGenerator<void> {
	yield* put(
		FormEngineActions.command({ activityId, engineEvent: FormEngineCommands.setCustomMessageEntry({ entry }) })
	);
}
