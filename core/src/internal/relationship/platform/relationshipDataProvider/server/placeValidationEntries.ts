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
