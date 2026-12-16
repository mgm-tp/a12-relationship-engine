// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { Activity } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import type { RelationshipEngineActions } from "../actions.js";
import { RelationshipEngineDataHolder } from "../dataHolder.js";

export function handleSetDataHolders(
	dataHolders: Activity.DataHolder[],
	action: Action<RelationshipEngineActions.Commands.SetDataHoldersPayload>
): Activity.DataHolder[] {
	const { dataHolders: updatedDataHolders } = action.payload;
	const result: Activity.DataHolder[] = [...dataHolders];

	for (const updatedDh of updatedDataHolders) {
		const idx = result.findIndex(Activity.DataHolder.hasDescriptor(updatedDh.descriptor));
		const { thumbnails, ...updatedDataHolder } = updatedDh;

		if (idx >= 0) {
			result[idx] = ensureBaselineSnapshot({
				...result[idx],
				...updatedDataHolder,
				slices: { ...result[idx].slices, ...updatedDataHolder.slices, thumbnails }
			});
		} else {
			// Very unlikely to happen, but just in case we add a new data holder
			result.push(
				ensureBaselineSnapshot({
					...updatedDataHolder,
					loadingState: "loaded",
					savingState: "not_saved",
					dirty: false,
					slices: { thumbnails }
				})
			);
		}
	}

	return result.map((dh) => {
		const wasUpdated = updatedDataHolders.some((u) => Activity.DataHolder.hasDescriptor(u.descriptor)(dh));

		if (!wasUpdated) {
			return dh;
		}

		return {
			...dh,
			loadingState: dh.loadingState === "loading" ? "loaded" : dh.loadingState,
			busy: false
		};
	});
}

function ensureBaselineSnapshot(dataHolder: Activity.DataHolder): Activity.DataHolder {
	if (!RelationshipEngineDataHolder.DocumentGraphDataHolder.isInstance(dataHolder)) {
		return dataHolder;
	}

	if (dataHolder.slices.initialDocumentGraph || !dataHolder.data) {
		return dataHolder;
	}

	return {
		...dataHolder,
		slices: {
			...dataHolder.slices,
			initialDocumentGraph: structuredClone(dataHolder.data)
		}
	};
}
