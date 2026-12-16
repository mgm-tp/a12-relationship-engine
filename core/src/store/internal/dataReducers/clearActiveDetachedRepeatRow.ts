// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import type { RelationshipEngineActions } from "../actions.js";
import { RelationshipEngineDataHolder } from "../dataHolder.js";

export function handleClearActiveDetachedRepeatRow(
	dataHolders: Activity.DataHolder[],
	action: Action<RelationshipEngineActions.Commands.ClearActiveDetachedRepeatRowPayload>
): Activity.DataHolder[] {
	const { instanceId } = action.payload;

	let mutated = false;
	const nextDataHolders = dataHolders.map((dataHolder) => {
		if (!RelationshipEngineDataHolder.SelectedItemsDataHolder.isInstance(dataHolder)) {
			return dataHolder;
		}

		if (dataHolder.descriptor.instanceId !== instanceId) {
			return dataHolder;
		}

		if (!dataHolder.slices.activeDetachedRepeatRow) {
			return dataHolder;
		}

		mutated = true;
		const { activeDetachedRepeatRow: _removed, ...restSlices } = dataHolder.slices;

		return {
			...dataHolder,
			slices: restSlices
		} as Activity.DataHolder;
	});

	return mutated ? nextDataHolders : dataHolders;
}
