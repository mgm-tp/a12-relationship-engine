// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { select } from "typed-redux-saga";
import type { SagaGenerator } from "typed-redux-saga";

import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";

import { RelationshipEngineDataHolder } from "../../dataHolder.js";

/**
 * Selects the `SelectedItemsDataHolder`s registered for `relationshipModel`, regardless of
 * direction — the event payload carries no target role, so this cannot narrow further.
 * @internal
 */
export function* selectAffectedSelectedItemsDataHolders(
	activityId: string,
	relationshipModel: string
): SagaGenerator<RelationshipEngineDataHolder.SelectedItemsDataHolder[]> {
	return (
		(yield* select(
			ActivitySelectors.activityPropById(activityId, (a) =>
				a.dataHolders
					.filter(RelationshipEngineDataHolder.SelectedItemsDataHolder.isInstance)
					.filter((dh) => dh.slices.uiConfiguration.relationshipName === relationshipModel)
			)
		)) ?? []
	);
}
