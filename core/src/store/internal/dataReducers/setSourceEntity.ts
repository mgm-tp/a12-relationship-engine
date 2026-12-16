// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { Activity } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import type { RelationshipEngineActions } from "../actions.js";
import { RelationshipEngineDataHolder } from "../dataHolder.js";

export function handleSetDataHolderSourceEntities(
	dataHolders: Activity.DataHolder[],
	action: Action<RelationshipEngineActions.Commands.SetSourceEntitiesPayload>
): Activity.DataHolder[] {
	const { updates } = action.payload;

	if (updates.length === 0) {
		return dataHolders;
	}

	let mutated = false;
	const nextDataHolders = dataHolders.map((dataHolder) => {
		const update = updates.find((candidate) => Activity.DataHolder.hasDescriptor(candidate.descriptor)(dataHolder));

		if (!update) {
			return dataHolder;
		}

		if (
			!RelationshipEngineDataHolder.AvailableItemsDataHolder.isInstance(dataHolder) &&
			!RelationshipEngineDataHolder.SelectedItemsDataHolder.isInstance(dataHolder) &&
			!RelationshipEngineDataHolder.DropdownSelectionDataHolder.isInstance(dataHolder)
		) {
			return dataHolder;
		}

		mutated = true;

		return {
			...dataHolder,
			slices: { ...dataHolder.slices, sourceEntity: update.sourceEntity }
		} as Activity.DataHolder;
	});

	return mutated ? nextDataHolders : dataHolders;
}
