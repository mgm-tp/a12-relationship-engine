// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { put, call, select, type SagaGenerator } from "typed-redux-saga";

import type { Activity } from "@com.mgmtp.a12.client/client-core";

import { DocumentSelectors } from "../../../../store/index.js";
import { SourceEntitySelectors } from "../../../../store/index.js";
import { RelationshipEngineActions } from "../../../../store/index.js";
import { RelationshipEngineDataHolder } from "../../../../store/index.js";
import type { SourceEntityHolder, SourceEntityUpdate } from "../../../../store/index.js";

/**
 * Resolves and dispatches source entity docRefs for overview and dropdown-selection data holders
 * (returns them with updates substituted); other data holders pass through unchanged.
 */
export function* prepareOverviewDataHolders(
	activityId: string,
	dataHolders: Activity.DataHolder[]
): SagaGenerator<Activity.DataHolder[]> {
	const overviewDataHolders = dataHolders.filter(isOverviewInstanceDataHolder);
	const dropdownDataHolders = dataHolders.filter(RelationshipEngineDataHolder.DropdownSelectionDataHolder.isInstance);

	if (overviewDataHolders.length === 0 && dropdownDataHolders.length === 0) {
		return dataHolders;
	}

	const rootDocRef = yield* select(DocumentSelectors.rootDocRef(activityId));

	// Resolve source entities for all holders that have sourceEntity
	const allHolders: SourceEntityHolder[] = [...overviewDataHolders, ...dropdownDataHolders];

	const { preparedDataHolders: preparedHolders, sourceEntityUpdates } = yield* call(prepareSourceEntities, {
		activityId,
		dataHolders: allHolders,
		rootDocRef: rootDocRef ?? undefined
	});

	if (sourceEntityUpdates.length > 0) {
		yield* put(RelationshipEngineActions.Commands.setSourceEntities({ activityId, updates: sourceEntityUpdates }));
	}

	// Rebuild the full data holders list, substituting prepared holders
	const preparedMap = new Map(preparedHolders.map((h) => [descriptorKey(h.descriptor), h as Activity.DataHolder]));

	return dataHolders.map((dh) => {
		const key = descriptorKey(dh.descriptor);

		return preparedMap.get(key) ?? dh;
	});
}

function isOverviewInstanceDataHolder(
	dataHolder: Activity.DataHolder
): dataHolder is RelationshipEngineDataHolder.InstanceDataHolder {
	return (
		RelationshipEngineDataHolder.AvailableItemsDataHolder.isInstance(dataHolder) ||
		RelationshipEngineDataHolder.SelectedItemsDataHolder.isInstance(dataHolder)
	);
}

function descriptorKey(descriptor: Activity.DataHolderDescriptor): string {
	return JSON.stringify(descriptor);
}

interface PrepareSourceEntitiesParams {
	readonly activityId: string;
	readonly dataHolders: SourceEntityHolder[];
	readonly rootDocRef?: string;
}

interface PrepareSourceEntitiesResult {
	readonly preparedDataHolders: SourceEntityHolder[];
	readonly sourceEntityUpdates: SourceEntityUpdate[];
}

function* prepareSourceEntities(params: PrepareSourceEntitiesParams): SagaGenerator<PrepareSourceEntitiesResult> {
	const { activityId, dataHolders, rootDocRef } = params;

	const preparedDataHolders: SourceEntityHolder[] = [];
	const updates: SourceEntityUpdate[] = [];

	for (const dataHolder of dataHolders) {
		const fallbackDocRef = dataHolder.slices.sourceEntity.docRef ?? rootDocRef ?? undefined;
		const resolvedDocRef = yield* select(SourceEntitySelectors.resolvedDocRef(activityId, dataHolder, fallbackDocRef));

		if (resolvedDocRef && dataHolder.slices.sourceEntity.docRef !== resolvedDocRef) {
			const updatedSourceEntity = { ...dataHolder.slices.sourceEntity, docRef: resolvedDocRef };
			const preparedHolder = {
				...dataHolder,
				slices: { ...dataHolder.slices, sourceEntity: updatedSourceEntity }
			} as SourceEntityHolder;
			preparedDataHolders.push(preparedHolder);
			updates.push({
				descriptor: dataHolder.descriptor,
				sourceEntity: updatedSourceEntity
			});
		} else {
			preparedDataHolders.push(dataHolder);
		}
	}

	return { preparedDataHolders, sourceEntityUpdates: updates };
}
