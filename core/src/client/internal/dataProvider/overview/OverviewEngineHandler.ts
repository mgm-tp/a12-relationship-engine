// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { call, type SagaGenerator } from "typed-redux-saga";

import type { Activity, DataProvider } from "@com.mgmtp.a12.client/client-core";
import {
	executeQueryPlan,
	type QueryExecutionPlan,
	type DataProvidersConfig
} from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import { RelationshipEngineDataHolder } from "../../../../store/index.js";
import type { RelationshipEngineActions } from "../../../../store/index.js";
import type { DataProviderHandler } from "../types.js";

import { createOERelationshipRequestSelectorMap } from "./OERequestSelectorMapFactory.js";
import { createRelationshipOverviewDataProvider } from "./RelationshipOverviewDataProvider.js";

/**
 * Handler for overview engine data loading operations.
 * Uses the RelationshipOverviewDataProvider with configurable getModels function.
 *
 * Returns collected results instead of dispatching directly, so the orchestrator
 * can batch all handler results into a single dispatch.
 *
 * This handler uses the Overview Engine's RequestSelectorMap API to customize query building,
 * allowing placeholder replacement and selectingItems handling without a custom data loader.
 */
export class OverviewEngineHandler implements DataProviderHandler {
	readonly name = "OverviewEngineHandler";
	private readonly overviewDataProvider: ReturnType<typeof createRelationshipOverviewDataProvider>;

	constructor(config?: DataProvidersConfig) {
		const requestSelectorMap = config?.requestSelectorMap ?? createOERelationshipRequestSelectorMap();

		this.overviewDataProvider = createRelationshipOverviewDataProvider({
			...config,
			requestSelectorMap
		});
	}

	canHandle(dataHolders: Activity.DataHolder[]): DataProviderHandler.CanHandleResult {
		const handled: Activity.DataHolder[] = [];
		const remaining: Activity.DataHolder[] = [];

		for (const dataHolder of dataHolders) {
			if (
				RelationshipEngineDataHolder.AvailableItemsDataHolder.isInstance(dataHolder) ||
				RelationshipEngineDataHolder.SelectedItemsDataHolder.isInstance(dataHolder)
			) {
				handled.push(dataHolder);
			} else {
				remaining.push(dataHolder);
			}
		}

		return { handled, remaining };
	}

	*planFor(params: DataProvider.LoadConfig): SagaGenerator<QueryExecutionPlan[]> {
		return yield* call(
			[this.overviewDataProvider, this.overviewDataProvider.planForDataHolders],
			params,
			params.dataHolders
		);
	}

	*handle(params: DataProvider.LoadConfig): SagaGenerator<RelationshipEngineActions.Commands.UpdatedDataHolder[]> {
		const plans = yield* call([this, this.planFor], params);

		return yield* call(executeQueryPlan, params.activityId, plans);
	}
}

/**
 * Creates a new OverviewEngineHandler instance.
 * @param config - Optional configuration for the overview data provider
 */
export function createOverviewEngineHandler(config?: DataProvidersConfig): OverviewEngineHandler {
	return new OverviewEngineHandler(config);
}
