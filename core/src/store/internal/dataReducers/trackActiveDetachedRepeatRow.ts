// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import type { RelationshipEngineActions } from "../actions.js";
import { RelationshipEngineDataHolder } from "../dataHolder.js";

export function handleTrackActiveDetachedRepeatRow(
	dataHolders: Activity.DataHolder[],
	action: Action<RelationshipEngineActions.Commands.TrackActiveDetachedRepeatRowPayload>
): Activity.DataHolder[] {
	const { instanceId, rowInstancePath, docRef, documentModelName } = action.payload;

	let mutated = false;
	const nextDataHolders = dataHolders.map((dataHolder) => {
		if (!RelationshipEngineDataHolder.SelectedItemsDataHolder.isInstance(dataHolder)) {
			return dataHolder;
		}

		if (dataHolder.descriptor.instanceId !== instanceId) {
			return dataHolder;
		}

		mutated = true;

		return {
			...dataHolder,
			slices: {
				...dataHolder.slices,
				activeDetachedRepeatRow: { rowInstancePath, docRef, documentModelName }
			}
		} as Activity.DataHolder;
	});

	return mutated ? nextDataHolders : dataHolders;
}
