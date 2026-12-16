// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { call, select, type SagaGenerator } from "typed-redux-saga";

import type { Activity, DataProvider } from "@com.mgmtp.a12.client/client-core";
import type { ModelsState } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import {
	type QueryExecutionPlan,
	OverviewEngineFactories,
	OverviewEngineSelectors,
	OverviewEngineDataProvider
} from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import { RelationshipEngineDataHolder } from "../../../../store/index.js";
import type { RelationshipOverviewProviderConfig } from "../types.js";

import { createDescriptorForwardingDataLoader } from "./descriptorForwardingDataLoader.js";

/**
 * Resolves the overview model per RE data-holder type (available-items vs. selected-items pick
 * different `component.*OverviewModel` fields) and forwards the data-holder descriptor so OE can
 * address the exact sibling holder.
 */
export class RelationshipOverviewDataProvider extends OverviewEngineDataProvider {
	constructor(config: RelationshipOverviewProviderConfig = {}) {
		super(createDescriptorForwardingDataLoader(OverviewEngineFactories.dataLoader), config);
	}

	*planForDataHolders(
		config: DataProvider.LoadConfig,
		dataHolders: Iterable<Activity.DataHolder>
	): SagaGenerator<QueryExecutionPlan[]> {
		const plans: QueryExecutionPlan[] = [];

		for (const dataHolder of dataHolders) {
			plans.push(yield* call([this, this.createExecutionPlan], config, dataHolder));
		}

		return plans;
	}

	protected *getModels(activityId: string, dataHolder?: Activity.DataHolder): SagaGenerator<ModelsState> {
		if (!RelationshipEngineDataHolder.Slices.isInstance(dataHolder?.slices)) {
			throw new Error(`Invalid Relationship Engine data holder slices.`);
		}

		const { component } = dataHolder.slices.uiConfiguration;
		const isAvailableItems = RelationshipEngineDataHolder.AvailableItemsDataHolder.isInstance(dataHolder);
		const overviewModelName = isAvailableItems
			? component?.availableItemsOverviewModel
			: component?.selectedItemsOverviewModel;

		if (!overviewModelName) {
			throw new Error(
				`Cannot resolve overview model name for data holder type: ${dataHolder.descriptor.type}, ` +
					`component: ${component?.componentType ?? "unknown"}`
			);
		}

		const modelsState = yield* select(OverviewEngineSelectors.modelsState(activityId, overviewModelName));

		if (!modelsState) {
			throw new Error(
				`ModelsState not resolved by OE selector for overviewModelName="${overviewModelName}", ` +
					`type: ${dataHolder.descriptor.type}, ` +
					`component: ${component?.componentType ?? "unknown"}`
			);
		}

		return modelsState;
	}
}

export function createRelationshipOverviewDataProvider(
	config?: RelationshipOverviewProviderConfig
): RelationshipOverviewDataProvider {
	return new RelationshipOverviewDataProvider(config);
}
