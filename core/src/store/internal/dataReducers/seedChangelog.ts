// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import { isActivityActionWithModelsInScenePayload } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import type { RelationshipEngineActions } from "../actions.js";
import { RelationshipEngineDataHolder } from "../dataHolder.js";
import { applyChange } from "../documentGraph/applyChange.js";
import type { Changelog } from "../state.js";

export function handleSeedChangelog(
	dataHolders: Activity.DataHolder[],
	action: Action<RelationshipEngineActions.Commands.SeedChangelogPayload>
): Activity.DataHolder[] {
	if (!isActivityActionWithModelsInScenePayload(action.payload)) {
		return dataHolders;
	}

	const { changes: rawChanges, modelsInScene, modelGraph } = action.payload;
	// Filter out cdmRootComputed entries — each activity must compute their own CDM root, independently.
	const changes = rawChanges
		.filter((c: Changelog.Change) => c.kind !== "cdmRootComputed")
		.map((c: Changelog.Change) => ({ ...c, inherited: true }) as Changelog.Change);

	return dataHolders.map((dh) => {
		if (RelationshipEngineDataHolder.ChangelogDataHolder.isInstance(dh)) {
			return {
				...dh,
				data: {
					changes: [...changes],
					checkpoints: []
				},
				dirty: false
			};
		}

		if (RelationshipEngineDataHolder.DocumentGraphDataHolder.isInstance(dh)) {
			// Apply all changes to DG but keep dirty false (baseline)
			let dg = dh.data;

			for (const change of changes) {
				dg = applyChange(dg, change, modelsInScene, modelGraph);
			}

			return {
				...dh,
				data: dg,
				dirty: false,
				slices: {
					...dh.slices,
					initialDocumentGraph: structuredClone(dg)
				}
			};
		}

		return dh;
	});
}
