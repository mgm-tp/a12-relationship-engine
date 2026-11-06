/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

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
		? (component?.availableItemsOverviewModel ?? component?.editConfiguration?.availableItemsOverviewModel)
		: (component?.selectedItemsOverviewModel ?? component?.editConfiguration?.selectedItemsOverviewModel);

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
