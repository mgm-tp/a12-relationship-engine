// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { assertCondition } from "../../../../shared/assertion.js";
import { type CdmData } from "../../../cddUtils/cdmData.js";
import { moveGroupInstance } from "../../../cddUtils/moveGroupInstance.js";

import { type ScdmDataHolderShape } from "../dhReducersImpl.js";

import { type HandleArgs } from "./handleArgs.js";

/**
 * @internal
 *
 * Handles moving regular (non-relationship) group instances in cdm data
 */
export function handleGroupMoved(initialState: ScdmDataHolderShape, args: HandleArgs): ScdmDataHolderShape {
	const { documentModels, modelGraph, change } = args;

	const initialData = initialState.data;
	if (!initialData) {
		return initialState;
	}

	assertCondition(change.type === "GroupMoved", "Change type doesn't fit handle function!");

	const cdmData: CdmData = {
		documentGraph: initialData.documentGraph,
		changeLog: initialData.changeLog,
		cddState: initialData.cddState
	};

	const updatedData = moveGroupInstance(cdmData, change.path, change.delta, documentModels, modelGraph);

	return {
		...initialState,
		data: {
			...updatedData
		}
	};
}
