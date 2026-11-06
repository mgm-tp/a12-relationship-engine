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
import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";

import { RelationshipEngineDataHolder } from "../../dataHolder.js";
import { DocumentSelectors } from "../document.js";
import { DocumentGraphSelectors } from "../documentGraph.js";
import { ModelSelectors } from "../model.js";
import { createSelector } from "../selector.js";

import { resolveSourceDocRefForHolder } from "./resolvedDocRef.js";
import type { UpdatesOptions, SourceEntityHolder, SourceEntityUpdate } from "./types.js";

/**
 * @internal
 * Resolves source entity updates for all overview and dropdown data holders in an activity, returning only holders whose `sourceEntity.docRef` changed.
 *
 * Resolution applies DetachedRepeat (Strategy 1), CDM hierarchy walk (Strategy 2), or global link scan (Strategy 3) against the activity's Document Graph.
 */
export function updates(activityId: string, options: UpdatesOptions = {}): Selector<SourceEntityUpdate[]> {
	return (state) => updatesReselect(state, activityId, options.overrideDocRef);
}

const updatesReselect = createSelector(
	[
		(state: object, activityId: string) =>
			ActivitySelectors.activityPropById(activityId, (a) =>
				a.dataHolders.filter(
					(dh): dh is SourceEntityHolder =>
						RelationshipEngineDataHolder.AvailableItemsDataHolder.isInstance(dh) ||
						RelationshipEngineDataHolder.SelectedItemsDataHolder.isInstance(dh) ||
						RelationshipEngineDataHolder.DropdownSelectionDataHolder.isInstance(dh)
				)
			)(state) ?? [],
		(state: object, activityId: string) => DocumentGraphSelectors.documentGraph(activityId)(state),
		(state: object, activityId: string) => ModelSelectors.formModelIndex(activityId)(state),
		(state: object, activityId: string) => DocumentSelectors.rootDocRef(activityId)(state),
		(state: object, activityId: string) => ModelSelectors.rootDocumentModel(activityId)(state),
		(_state: object, _activityId: string, overrideDocRef: string | undefined) => overrideDocRef
	],
	(dataHolders, documentGraph, fmIndex, rootDocRef, rootDocumentModel, overrideDocRef): SourceEntityUpdate[] => {
		if (dataHolders.length === 0) {
			return [];
		}

		if (!fmIndex) {
			return [];
		}

		if (!documentGraph) {
			return [];
		}

		const documentModel = rootDocumentModel?.documentModel;
		const updates: SourceEntityUpdate[] = [];

		for (const dataHolder of dataHolders) {
			const fallbackDocRef = overrideDocRef ?? dataHolder.slices.sourceEntity.docRef ?? rootDocRef ?? undefined;
			const resolvedDocRef = resolveSourceDocRefForHolder(
				dataHolder,
				documentGraph,
				fmIndex,
				documentModel,
				fallbackDocRef,
				rootDocRef ?? undefined
			);

			if (resolvedDocRef && dataHolder.slices.sourceEntity.docRef !== resolvedDocRef) {
				updates.push({
					descriptor: dataHolder.descriptor,
					sourceEntity: { ...dataHolder.slices.sourceEntity, docRef: resolvedDocRef }
				});
			}
		}

		return updates;
	}
);
