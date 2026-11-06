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

import type { Selector } from "@com.mgmtp.a12.client/client-core";

import { RelationshipEngineDataHolder } from "../../dataHolder.js";
import { DataHolderSelectors } from "../dataHolder.js";
import { createSelector } from "../selector.js";

import { resolveDropdownDataHolder } from "./resolveDropdownDataHolder.js";

/**
 * Meta state of the dropdown (excludes items — read those via the narrow selectors).
 * @internal
 */
export interface DropdownMetaState {
	readonly availableItemsFullCount: number;
	readonly isLoading: boolean;
	readonly searchText: string | undefined;
	readonly pageNumber: number;
	readonly sourceRole: string;
}

/**
 * Selects the meta state (counts, loading, pagination, source role); items are exposed via {@link availableItems} / {@link selectedItem}.
 * @internal
 */
export function meta(
	activityId: string,
	sourceDocRef: string | undefined,
	relationshipName: string,
	targetRole: string
): Selector<DropdownMetaState> {
	return (state) => {
		const dataHolder = resolveDropdownDataHolder(activityId, sourceDocRef, relationshipName, targetRole)(state);

		if (!dataHolder) {
			return DEFAULT_META_STATE;
		}

		return metaReselect(state, activityId, dataHolder.descriptor.instanceId);
	};
}

const DEFAULT_META_STATE: DropdownMetaState = {
	availableItemsFullCount: 0,
	isLoading: false,
	searchText: undefined,
	pageNumber: 0,
	sourceRole: ""
};

const metaReselect = createSelector(
	[
		(state: object, activityId: string, instanceId: string) =>
			DataHolderSelectors.byDescriptor(
				activityId,
				RelationshipEngineDataHolder.DropdownSelectionDataHolder.createDescriptor(instanceId),
				RelationshipEngineDataHolder.DropdownSelectionDataHolder.isInstance
			)(state)
	],
	(dh): DropdownMetaState => {
		if (!dh) {
			return DEFAULT_META_STATE;
		}

		const { data, slices } = dh;

		return {
			availableItemsFullCount: data?.availableItemsFullCount ?? 0,
			isLoading: slices.isLoading,
			searchText: slices.searchText,
			pageNumber: slices.pageNumber,
			sourceRole: slices.sourceEntity.role
		};
	}
);
