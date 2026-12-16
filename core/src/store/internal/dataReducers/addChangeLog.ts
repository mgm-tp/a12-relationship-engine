// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import {
	Model,
	type ReferencedModel,
	isActivityActionWithModelsInScenePayload
} from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";
import type { ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { RelationshipEngineActions } from "../actions.js";
import { RelationshipEngineDataHolder } from "../dataHolder.js";
import { applyChange } from "../documentGraph/applyChange.js";
import { marksActivityDirty } from "../utils/computeDirtyFromChanges.js";
import { toCdd } from "../utils/toCdd.js";

/** @internal */
export function handleAddChangelog(
	dataHolders: Activity.DataHolder[],
	action: Action<RelationshipEngineActions.Commands.AddChangeLogPayload>,
	defaultDataHolder: Activity.DataHolder
): Activity.DataHolder[] {
	if (!isActivityActionWithModelsInScenePayload(action.payload)) {
		return dataHolders;
	}

	const { change, modelsInScene, modelGraph } = action.payload;

	return applyChanges(dataHolders, [change], defaultDataHolder, modelsInScene, modelGraph);
}

/** @internal */
export function handleAddChangelogs(
	dataHolders: Activity.DataHolder[],
	action: Action<RelationshipEngineActions.Commands.AddChangeLogsPayload>,
	defaultDataHolder: Activity.DataHolder
): Activity.DataHolder[] {
	if (!isActivityActionWithModelsInScenePayload(action.payload)) {
		return dataHolders;
	}

	const { changes, modelsInScene, modelGraph } = action.payload;

	if (changes.length === 0) {
		return dataHolders;
	}

	return applyChanges(dataHolders, changes, defaultDataHolder, modelsInScene, modelGraph);
}

function applyChanges(
	dataHolders: Activity.DataHolder[],
	changes: RelationshipEngineActions.Commands.AddChangeLogsPayload["changes"],
	defaultDataHolder: Activity.DataHolder,
	modelsInScene: ReferencedModel.Instance[],
	modelGraph: ModelGraph
): Activity.DataHolder[] {
	// Same rule the checkpoint and merge reducers use: entries nobody typed leave `dirty` alone.
	const userEdited = changes.some(marksActivityDirty);

	const updatedDataHolders = dataHolders.map((dataHolder) => {
		if (RelationshipEngineDataHolder.ChangelogDataHolder.isInstance(dataHolder)) {
			return {
				...dataHolder,
				data: {
					changes: [...dataHolder.data.changes, ...changes],
					checkpoints: dataHolder.data.checkpoints
				},
				dirty: dataHolder.dirty || userEdited
			};
		}

		if (RelationshipEngineDataHolder.DocumentGraphDataHolder.isInstance(dataHolder)) {
			// Sequential: each entry patches the graph the previous one produced.
			const documentGraph = changes.reduce(
				(graph, change) => applyChange(graph, change, modelsInScene, modelGraph),
				dataHolder.data
			);

			return {
				...dataHolder,
				data: documentGraph,
				dirty: dataHolder.dirty || userEdited
			};
		}

		return dataHolder;
	});

	const documentGraphDataHolder = updatedDataHolders.find(
		RelationshipEngineDataHolder.DocumentGraphDataHolder.isInstance
	);

	if (!documentGraphDataHolder) {
		return updatedDataHolders;
	}

	const cdmName = documentGraphDataHolder.slices.cdmName;
	const cdmModel = modelsInScene.find((r) => r.loadingState === "loaded" && r.model.header.id === cdmName);
	const rootDocRef = defaultDataHolder.descriptor.instance;

	if (cdmModel?.loadingState !== "loaded" || !Model.isDocumentModel(cdmModel?.model) || !rootDocRef) {
		return updatedDataHolders;
	}

	const rootGroup = cdmModel.model.content.modelRoot;
	const defaultDescriptor = defaultDataHolder.descriptor;

	return updatedDataHolders.map((dataHolder) => {
		if (dataHolder.descriptor === defaultDescriptor) {
			const document = toCdd(documentGraphDataHolder.data, rootDocRef, rootGroup);

			return { ...dataHolder, data: { ...dataHolder.data, document } };
		}

		return dataHolder;
	});
}
