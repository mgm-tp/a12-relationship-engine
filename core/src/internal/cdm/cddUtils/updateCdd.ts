// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { type PartialCddState } from "../cdd/core/cddState.js";
import { reduceCddState } from "../cdd/core/impl/cddStateImpl.js";

import { type CdmData } from "./cdmData.js";

/** @internal */
export function updateCdd(previousData: CdmData, nextData: CdmData, updatePartialCddState?: PartialCddState): CdmData {
	const dg = nextData.documentGraph;
	const nextChangeCounter = nextData.changeLog.changeCounter;
	const previousCddState = previousData.cddState;

	const cddState = reduceCddState(dg, nextChangeCounter, previousCddState, updatePartialCddState);

	return {
		...nextData,
		cddState
	};
}
