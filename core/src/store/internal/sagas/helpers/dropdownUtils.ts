// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { select } from "typed-redux-saga";
import type { SagaGenerator } from "typed-redux-saga";

import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";

import { RelationshipEngineDataHolder } from "../../dataHolder.js";
import { DocumentSelectors } from "../../selectors/document.js";

/**
 * Retrieves the DropdownSelectionDataHolder for the given activity and instance ID.
 * Saga-compatible version of the middleware's findDropdownDataHolder helper.
 */
export function* selectDropdownDataHolder(
	activityId: string,
	instanceId: string
): SagaGenerator<RelationshipEngineDataHolder.DropdownSelectionDataHolder | undefined> {
	return yield* select(
		ActivitySelectors.activityPropById(activityId, (activity) =>
			activity.dataHolders
				.filter(RelationshipEngineDataHolder.DropdownSelectionDataHolder.isInstance)
				.find((dh: RelationshipEngineDataHolder.DropdownSelectionDataHolder) => dh.descriptor.instanceId === instanceId)
		)
	);
}

/**
 * Resolves the source document reference for a dropdown data holder.
 * Priority: `slices.sourceEntity.docRef` > the activity's root document ref (`DocumentSelectors.rootDocRef`).
 * Saga-compatible version of the middleware's resolveSourceDocRef helper.
 */
export function* selectSourceDocRef(
	activityId: string,
	dropdownHolder: RelationshipEngineDataHolder.DropdownSelectionDataHolder
): SagaGenerator<string | undefined> {
	if (dropdownHolder.slices.sourceEntity.docRef) {
		return dropdownHolder.slices.sourceEntity.docRef;
	}

	return yield* select(DocumentSelectors.rootDocRef(activityId));
}
