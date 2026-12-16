// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { put, select, debounce, type SagaGenerator } from "typed-redux-saga";

import { ActivityActions, ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import { RelationshipEngineActions } from "../actions.js";
import { RelationshipEngineDataHolder } from "../dataHolder.js";

const DROPDOWN_DEBOUNCE_MS = 300;

export function* loadDropdownCandidatesSaga(): SagaGenerator<void> {
	yield* debounce(DROPDOWN_DEBOUNCE_MS, RelationshipEngineActions.Events.loadDropdownData, handleLoadDropdownData);
}

function* handleLoadDropdownData(
	action: Action<RelationshipEngineActions.Events.LoadDropdownDataPayload>
): SagaGenerator<void> {
	const { activityId, instanceId, searchText, pageNumber } = action.payload;

	yield* put(
		RelationshipEngineActions.Commands.setDropdownLoading({
			activityId,
			instanceId,
			isLoading: true
		})
	);

	yield* put(
		RelationshipEngineActions.Commands.setDropdownSearchState({
			activityId,
			instanceId,
			searchText,
			pageNumber
		})
	);

	const dropdownDataHolder = yield* select(
		ActivitySelectors.activityPropById(activityId, (activity) =>
			activity?.dataHolders.find(
				(dh) =>
					RelationshipEngineDataHolder.DropdownSelectionDataHolder.isInstance(dh) &&
					dh.descriptor.instanceId === instanceId
			)
		)
	);

	if (!dropdownDataHolder) {
		return;
	}

	const dropdownPayload: Record<string, string> = { dropdownLoadMode: "availableItems" };
	yield* put(
		ActivityActions.loadData({
			activityId,
			dataHolderDescriptors: [dropdownDataHolder.descriptor],
			...dropdownPayload
		})
	);
}
