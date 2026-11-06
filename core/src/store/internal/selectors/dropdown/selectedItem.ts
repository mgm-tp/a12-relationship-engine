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
import { ChangelogSelectors } from "../changelog.js";
import { DataHolderSelectors } from "../dataHolder.js";
import { DocumentGraphSelectors } from "../documentGraph.js";
import { resolveLoadedDocumentByDocRef } from "../documentGraph/utils.js";
import { createSelector } from "../selector.js";

import { availableItems } from "./availableItems.js";
import { resolveDropdownDataHolder } from "./resolveDropdownDataHolder.js";
import type { DropDownItem } from "./types.js";

/**
 * Selects the effective selected item of a relationship's `DropDownSelection` UI component,
 * identified by `sourceDocRef`, `relationshipName` and `targetRole`. Returns `undefined` when no
 * matching data holder is found. If multiple UI models share the same triple, the first matching
 * holder in the activity's data holder order wins — a known, accepted limitation.
 * @experimental
 */
export function selectedItem(
	activityId: string,
	sourceDocRef: string | undefined,
	relationshipName: string,
	targetRole: string
): Selector<DropDownItem | undefined> {
	return (state) => {
		const dataHolder = resolveDropdownDataHolder(activityId, sourceDocRef, relationshipName, targetRole)(state);

		if (!dataHolder) {
			return undefined;
		}

		const instanceId = dataHolder.descriptor.instanceId;
		const { slices } = dataHolder;
		const holderSourceDocRef = slices.sourceEntity.docRef ?? undefined;
		const { relationshipName: holderRelationshipName, targetRole: holderTargetRole } = slices.uiConfiguration;
		// See availableItems.ts for why holderSourceDocRef is guaranteed non-falsy here.
		const lifecycle = ChangelogSelectors.lifecycleStatesByDoc(
			activityId,
			holderSourceDocRef,
			holderRelationshipName,
			holderTargetRole
		)(state);

		const persisted = persistedSelectedItemReselect(state, activityId, instanceId);
		const items = availableItems(activityId, sourceDocRef, relationshipName, targetRole)(state);

		return resolveEffectiveSelectedItem(persisted, lifecycle, items);
	};
}

const persistedSelectedItemReselect = createSelector(
	[
		(state: object, activityId: string, instanceId: string) =>
			DataHolderSelectors.byDescriptor(
				activityId,
				RelationshipEngineDataHolder.DropdownSelectionDataHolder.createDescriptor(instanceId),
				RelationshipEngineDataHolder.DropdownSelectionDataHolder.isInstance
			)(state),
		(state: object, activityId: string) => DocumentGraphSelectors.documentGraph(activityId)(state)
	],
	(dh, documentGraph): DropDownItem | undefined => {
		const rawSelected = dh?.data?.selectedItem;

		if (!rawSelected) {
			return undefined;
		}

		const liveDoc = resolveLoadedDocumentByDocRef(documentGraph, rawSelected.docRef);

		return {
			docRef: rawSelected.docRef,
			document: liveDoc ?? rawSelected.document,
			sourceDocRef: dh?.slices.sourceEntity.docRef ?? undefined
		};
	}
);

function resolveEffectiveSelectedItem(
	persistedItem: DropDownItem | undefined,
	lifecycle: ChangelogSelectors.LifecycleSets,
	availableItemsList: ReadonlyArray<DropDownItem>
): DropDownItem | undefined {
	// Pending additions take priority — use the most recently added target
	if (lifecycle.added.length > 0) {
		const lastAdded = lifecycle.added[lifecycle.added.length - 1];
		const addedItem = availableItemsList.find((c) => c.docRef === lastAdded);

		if (addedItem) {
			return addedItem;
		}

		// Document not yet loaded (availableItems skips unloaded docs) — keep the prior selection
		// until it lands, unless that prior selection was itself removed/withdrawn.
		return isRemovedOrWithdrawn(persistedItem, lifecycle) ? undefined : persistedItem;
	}

	// If the persisted selection was removed or withdrawn, clear it
	if (isRemovedOrWithdrawn(persistedItem, lifecycle)) {
		return undefined;
	}

	return persistedItem;
}

function isRemovedOrWithdrawn(
	persistedItem: DropDownItem | undefined,
	lifecycle: ChangelogSelectors.LifecycleSets
): boolean {
	return (
		!!persistedItem &&
		(lifecycle.removed.includes(persistedItem.docRef) || lifecycle.withdrawn.includes(persistedItem.docRef))
	);
}
