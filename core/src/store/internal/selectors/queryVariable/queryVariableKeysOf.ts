// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Activity, ModelMap, Selector } from "@com.mgmtp.a12.client/client-core";
import { Model, ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";
import type { Query } from "@com.mgmtp.a12.dataservices/dataservices-access";
import { isOverviewModel } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import { isQueryModel } from "@com.mgmtp.a12.querymodel/querymodel-core";

import { RelationshipEngineDataHolder } from "../../dataHolder.js";
import { createSelector } from "../selector.js";

import { queryVariableKeys } from "./keys.js";

/**
 * The variable keys a holder's queries reference, as the reference-stable array `values` filters with.
 *
 * @internal
 */
export function queryVariableKeysOf(dataHolder: Activity.DataHolder): Selector<readonly string[]> {
	return (state) => variableKeysReselect(state, dataHolder);
}

// Keys come back as an array, not a `Set`: the memoization compares results shallowly, and two
// `Set`s carry no own properties to compare, so a stale one would be kept forever.
const variableKeysReselect = createSelector(
	[
		(state: object) => ClientModelSelectors.models()(state),
		(_state: object, dataHolder: Activity.DataHolder) => dataHolder
	],
	(models, dataHolder): readonly string[] => variableKeysOf(dataHolder, models)
);

function variableKeysOf(dataHolder: Activity.DataHolder, models: ModelMap): readonly string[] {
	const keys = new Set<string>();

	for (const queryModelName of queryModelNames(dataHolder, models)) {
		const queryModelRaw = models[queryModelName];

		if (isQueryModel(queryModelRaw)) {
			for (const key of queryVariableKeys(queryModelRaw.content as Query.QueryRoot)) {
				keys.add(key);
			}
		}
	}

	return [...keys];
}

function queryModelNames(dataHolder: Activity.DataHolder, models: ModelMap): string[] {
	const { slices } = dataHolder;

	if (RelationshipEngineDataHolder.DropdownSelectionDataHolder.isInstance(dataHolder)) {
		return [slices.selectedItemQueryModel, slices.availableItemsQueryModel].filter(isQueryModelName);
	}

	if (!RelationshipEngineDataHolder.Slices.isInstance(slices)) {
		return [];
	}

	const component = slices.uiConfiguration.component;
	const overviewModelName = RelationshipEngineDataHolder.AvailableItemsDataHolder.isInstance(dataHolder)
		? component?.availableItemsOverviewModel
		: component?.selectedItemsOverviewModel;

	const queryModelName = overviewModelName ? overviewQueryModelName(overviewModelName, models) : undefined;

	return queryModelName ? [queryModelName] : [];
}

function overviewQueryModelName(overviewModelName: string, models: ModelMap): string | undefined {
	const overviewModelRaw = models[overviewModelName];

	if (!overviewModelRaw || Model.Error.isInstance(overviewModelRaw) || !isOverviewModel(overviewModelRaw)) {
		return undefined;
	}

	return overviewModelRaw.header.modelReferences?.find(
		(reference) => reference.purpose === "query-model-for-overview" && reference.modelType === "query"
	)?.reference;
}

function isQueryModelName(queryModelName: unknown): queryModelName is string {
	return typeof queryModelName === "string" && queryModelName !== "";
}
