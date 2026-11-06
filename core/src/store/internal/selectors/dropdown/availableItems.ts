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
import { DocumentSelectors } from "../document.js";
import { DocumentGraphSelectors } from "../documentGraph.js";
import { resolveLoadedDocumentByDocRef } from "../documentGraph/utils.js";
import { createSelector } from "../selector.js";

import { resolveDropdownDataHolder } from "./resolveDropdownDataHolder.js";
import type { DropDownItem } from "./types.js";

/**
 * Selects the available items of a relationship's `DropDownSelection` UI component, identified by
 * `sourceDocRef`, `relationshipName` and `targetRole`. Returns an empty array when no matching
 * data holder is found. If multiple UI models share the same triple, the first matching holder in
 * the activity's data holder order wins — a known, accepted limitation.
 * @experimental
 */
export function availableItems(
	activityId: string,
	sourceDocRef: string | undefined,
	relationshipName: string,
	targetRole: string
): Selector<ReadonlyArray<DropDownItem>> {
	return (state) => {
		const dataHolder = resolveDropdownDataHolder(activityId, sourceDocRef, relationshipName, targetRole)(state);

		if (!dataHolder) {
			return [];
		}

		const instanceId = dataHolder.descriptor.instanceId;
		const base = dataHolder.data ? availableItemsReselect(state, activityId, instanceId) : [];
		const { slices } = dataHolder;
		const holderSourceDocRef = slices.sourceEntity.docRef ?? undefined;
		const { relationshipName: holderRelationshipName, targetRole: holderTargetRole } = slices.uiConfiguration;
		// holderSourceDocRef is guaranteed non-falsy here (resolveDropdownDataHolder already matched it
		// against the query's sourceDocRef); passing it keeps lifecycle matching scoped to this source.
		const lifecycle = ChangelogSelectors.lifecycleStatesByDoc(
			activityId,
			holderSourceDocRef,
			holderRelationshipName,
			holderTargetRole
		)(state);

		if (lifecycle.added.length === 0) {
			return base;
		}

		return mergeChangelogAddedItems(base, lifecycle.added, state, activityId, holderSourceDocRef);
	};
}

const availableItemsReselect = createSelector(
	[
		(state: object, activityId: string, instanceId: string) =>
			DataHolderSelectors.byDescriptor(
				activityId,
				RelationshipEngineDataHolder.DropdownSelectionDataHolder.createDescriptor(instanceId),
				RelationshipEngineDataHolder.DropdownSelectionDataHolder.isInstance
			)(state),
		(state: object, activityId: string) => DocumentGraphSelectors.documentGraph(activityId)(state)
	],
	(dh, documentGraph) => {
		if (!dh?.data) {
			return [] as ReadonlyArray<DropDownItem>;
		}

		const sourceDocRef = dh.slices.sourceEntity.docRef ?? undefined;

		return dh.data.availableItems.map(function toAvailableItem(item): DropDownItem {
			const liveDoc = resolveLoadedDocumentByDocRef(documentGraph, item.docRef);

			return {
				docRef: item.docRef,
				document: liveDoc ?? item.document,
				sourceDocRef
			};
		});
	}
);

function mergeChangelogAddedItems(
	base: ReadonlyArray<DropDownItem>,
	added: readonly string[],
	state: object,
	activityId: string,
	sourceDocRef: string | undefined
): ReadonlyArray<DropDownItem> {
	const existingDocRefs = new Set(base.map((c) => c.docRef));
	const extras: DropDownItem[] = [];

	for (const addedDocRef of added) {
		if (existingDocRefs.has(addedDocRef)) {
			continue;
		}

		const doc = DocumentSelectors.document(activityId, addedDocRef)(state);

		if (!doc) {
			continue;
		}

		extras.push({ docRef: addedDocRef, document: doc, sourceDocRef });
	}

	return extras.length === 0 ? base : [...extras, ...base];
}
