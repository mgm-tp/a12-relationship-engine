// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { call, select, type SagaGenerator } from "typed-redux-saga";

import type { DataProvider } from "@com.mgmtp.a12.client/client-core";
import { Activity, ActivitySelectors } from "@com.mgmtp.a12.client/client-core";

import type { RelationshipEngineActions } from "../../../../store/index.js";
import { ModelSelectors, RelationshipEngineDataHolder } from "../../../../store/index.js";
import {
	type RequestSelectorMapNG as RERequestSelectorMap,
	DefaultRequestSelectorMapNG as REDefaultRequestSelectorMap
} from "../../requestSelectorMap.js";
import type { DataProviderHandler } from "../types.js";

import { loadDocumentGraph, loadNonCdmDocumentGraph, type DocumentLoadResult } from "./document.js";

/**
 * Handler for loading the default (document / documentGraph) data holder.
 *
 * This handler picks the "default" data holder from the activity and loads it:
 * - For CDD activities it calls `loadDocumentGraph`.
 * - For non-CDM activities it calls `loadNonCdmDocumentGraph`.
 *
 * The loaded data is dispatched via `RelationshipEngineActions.Commands.setDataHolders`.
 */
export class DefaultDocumentHandler implements DataProviderHandler {
	readonly name = "DefaultDocumentHandler";
	private readonly requestSelectorMap: RERequestSelectorMap;

	constructor(requestSelectorMap?: RERequestSelectorMap) {
		this.requestSelectorMap = requestSelectorMap ?? REDefaultRequestSelectorMap;
	}

	canHandle(dataHolders: Activity.DataHolder[]): DataProviderHandler.CanHandleResult {
		const handled: Activity.DataHolder[] = [];
		const remaining: Activity.DataHolder[] = [];

		for (const dataHolder of dataHolders) {
			if (!RelationshipEngineDataHolder.isInstance(dataHolder)) {
				handled.push(dataHolder);
			} else {
				remaining.push(dataHolder);
			}
		}

		return { handled, remaining };
	}

	*handle(params: DataProvider.LoadConfig): SagaGenerator<RelationshipEngineActions.Commands.UpdatedDataHolder[]> {
		const result = yield* call(this.handleWithThumbnails.bind(this), params);

		return result.updates;
	}

	/**
	 * Loads the default data holder and returns updates alongside the collected thumbnail map.
	 * @internal
	 */
	*handleWithThumbnails(params: DataProvider.LoadConfig): SagaGenerator<DocumentLoadResult> {
		if (!params.dataHolders || params.dataHolders.length === 0) {
			return { updates: [], thumbnails: {} };
		}

		// Find the default data holder from the activity store (authoritative source)
		const existingDefaultDataHolder = yield* select(
			ActivitySelectors.activityPropById(params.activityId, Activity.findDefaultDataHolder)
		);

		// Find the matching holder in the provided data holders list
		const defaultDataHolder =
			existingDefaultDataHolder &&
			params.dataHolders.find(Activity.DataHolder.hasDescriptor(existingDefaultDataHolder.descriptor));

		if (!defaultDataHolder) {
			return { updates: [], thumbnails: {} };
		}

		return yield* call(this.loadDefaultDataHolder.bind(this), params, defaultDataHolder);
	}

	private *loadDefaultDataHolder(
		params: DataProvider.LoadConfig,
		defaultDataHolder: Activity.DataHolder
	): SagaGenerator<DocumentLoadResult> {
		const isCdm = yield* select(ModelSelectors.isCdmActivity(params.activityId));

		if (isCdm) {
			return yield* call(loadDocumentGraph, params, defaultDataHolder, this.requestSelectorMap);
		}

		return yield* call(loadNonCdmDocumentGraph, params, defaultDataHolder, this.requestSelectorMap);
	}
}

/**
 * Creates a new DefaultDocumentHandler instance.
 */
export function createDefaultDocumentHandler(): DefaultDocumentHandler {
	return new DefaultDocumentHandler();
}
