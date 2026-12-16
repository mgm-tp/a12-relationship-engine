// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/cdd
 * @experimental
 */

import { assertCondition } from "../../../../shared/assertion.js";
import type { ScdmDataHolderShape } from "../dhReducersImpl.js";

import type { HandleArgs } from "./handleArgs.js";
import { handleValueChanged } from "./handleValueChanged.js";

/**
 * Handles a group removed change in the cdd by applying the equivalent document
 * change to the DG and updating the cdd afterwards.
 *
 * Note: A group removed change cannot occur for relationship-bound groups since
 * they are not rendered as form engine repeats but as relationship ui
 * components that not do fire "GroupRemoved" changes. That's why, these changes
 * can be handled like any other change to a document by apply the
 * handleValueChanged function.
 */
/** @internal */
export function handleGroupRemoved(initialState: ScdmDataHolderShape, args: HandleArgs): ScdmDataHolderShape {
	const { change } = args;

	assertCondition(change.type === "GroupRemoved", "Change type doesn't fit handle function!");

	const cdm = initialState.data?.cddState.cdm;

	if (cdm === undefined) {
		return initialState;
	}

	return handleValueChanged(initialState, {
		...args,
		change: { type: "GroupRemoved", path: change.path }
	});
}
