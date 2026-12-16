// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */
import deepEqual from "fast-deep-equal";
import { call, type SagaGenerator } from "typed-redux-saga";

import type { Activity, DataProvider } from "@com.mgmtp.a12.client/client-core";

import { type RequestSelectorMap, DefaultRequestSelectorMap } from "../../../server-connectors/request-selector-map.js";
import { assertUnreachable } from "../../../shared/assertion.js";
import { Relationship as RelationshipClientApi } from "../../relationship.js";

import { deleteData } from "./delete.js";
import { loadData } from "./load.js";
import { saveData } from "./save.js";

function isRelevantDataHolder(dataHolder: Activity.DataHolder): boolean {
	return (
		RelationshipClientApi.LinkDataHolder.isInstance(dataHolder) ||
		RelationshipClientApi.CandidateDataHolder.isInstance(dataHolder)
	);
}

function isRelationshipActivity(activity: Activity): boolean {
	const dataHolders = activity.dataHolders ?? [];

	return (
		dataHolders.some((dh) => RelationshipClientApi.LinkDataHolder.isInstance(dh)) &&
		dataHolders.some((dh) => RelationshipClientApi.CandidateDataHolder.isInstance(dh))
	);
}

/**
 * Creates a {@link DataProvider} for relationships.
 */
export function createRelationshipDataProvider(options?: { requestSelectorMap?: RequestSelectorMap }): DataProvider {
	const requestSelectorMap = options?.requestSelectorMap ?? DefaultRequestSelectorMap;

	return {
		name: "RelationshipDataProvider",
		canHandle({ activityId, operation, dataHolder, activities }: DataProvider.CanHandleConfig): boolean {
			switch (operation) {
				case "load":
					return isRelevantDataHolder(dataHolder);
				case "save":
				case "delete": {
					const activity = activities[activityId];

					if (activity === undefined) {
						return false;
					}

					if (!isRelationshipActivity(activity)) {
						return false;
					}

					return isRelevantDataHolder(dataHolder) || deepEqual(dataHolder.descriptor, activity.descriptor);
				}

				default:
					return false;
			}
		},
		*provideData(config: DataProvider.ProvideDataConfig): SagaGenerator<void> {
			switch (config.operation) {
				case "load": {
					yield* call(loadData, config, requestSelectorMap);
					break;
				}

				case "save": {
					yield* call(saveData, config, requestSelectorMap);
					break;
				}

				case "delete": {
					yield* call(deleteData, config, requestSelectorMap);
					break;
				}

				default:
					assertUnreachable(config);
			}
		}
	};
}
