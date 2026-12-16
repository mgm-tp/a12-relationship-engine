// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { put, call, select, type SagaGenerator } from "typed-redux-saga";

import type { DataProvider } from "@com.mgmtp.a12.client/client-core";
import { type Activity, ActivitySelectors } from "@com.mgmtp.a12.client/client-core";

import { RelationshipEngineActions } from "../../../../store/index.js";
import { selectUiModelInstances } from "../utils.js";

/**
 * Ensures all relationship data holders are initialized and returns the refreshed list of holders.
 *
 * `uiModelInstances` is empty for a claimed leaf child with zero own relationship-ui models
 * (see `selectUiModelInstances`/`hasChangelogBearingParent` in `../utils.js`); the
 * `Commands.initDataHolders` reducer unconditionally creates the `ChangelogDataHolder`
 * and `DocumentGraphDataHolder` (plus Parent-Link-Descriptor seeding) regardless of `instances`
 * length. Inherited-change seeding for such children happens separately during document-graph
 * loading in `document.ts` (`resolveSeedFromParent`).
 */
export function* initDataHolders(params: DataProvider.LoadConfig): SagaGenerator<Activity.DataHolder[]> {
	const uiModelInstances = yield* call(selectUiModelInstances, params.activityId);
	yield* put(
		RelationshipEngineActions.Commands.initDataHolders({
			activityId: params.activityId,
			instances: uiModelInstances
		})
	);
	const updatedDataHolders = yield* select(ActivitySelectors.activityPropById(params.activityId, (a) => a.dataHolders));

	if (!updatedDataHolders) {
		throw new Error(`Data holders were not set for activity ${params.activityId} after initialization.`);
	}

	return updatedDataHolders;
}
