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

import { expectSaga } from "redux-saga-test-plan";
import { vi, expect } from "vitest";

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import {
	resolveSeedFromParent,
	type ChildData
} from "../../../client/internal/dataProvider/load/resolveSeedFromParent.js";
import { RelationshipEngineActions } from "../actions.js";
import { RelationshipEngineDataHolder } from "../dataHolder.js";
import { onLinkRowClickedMiddleware } from "../middlewares/onLinkRowClicked.js";
import { DocumentGraph } from "../state.js";

import {
	CATEGORY_DOCUMENT_MODEL,
	CHILD_ROLE,
	PARENT_INSTANCE,
	PARENT_ROLE,
	RELATIONSHIP_NAME
} from "./mergeChangelog.sameChildReedit.test-helpers.js";

const SELECTED_ITEMS_INSTANCE_ID = "reedit-reopen-table-list";

type CreatedActivityAction = Action<{ activity: Activity }>;

function buildSelectedItemsDataHolder(
	extendParentActivityDescriptor?: true
): DeepPartial<RelationshipEngineDataHolder.SelectedItemsDataHolder> {
	return {
		descriptor: { type: "selected", feature: "relationship", instanceId: SELECTED_ITEMS_INSTANCE_ID },
		slices: {
			sourceEntity: { docRef: PARENT_INSTANCE, role: PARENT_ROLE },
			formModelPath: null,
			uiConfiguration: {
				relationshipName: RELATIONSHIP_NAME,
				targetRole: CHILD_ROLE,
				modificationConfiguration: extendParentActivityDescriptor ? { extendParentActivityDescriptor } : {},
				component: {}
			}
		}
	};
}

/** Captures the `ActivityActions.create` action a real drafting-row click produces — the seam a reopened editor is spawned from. */
export function dispatchRealRowClick(
	parentDataHolders: Activity.DataHolder[],
	documentId: string,
	linkId: string,
	extendParentActivityDescriptor?: true
): CreatedActivityAction {
	const state = {
		activities: {
			parent: {
				id: "parent",
				// `parentRelationshipRole` reaches the reopened child only when extendParentActivityDescriptor spreads the parent descriptor.
				descriptor: { instance: PARENT_INSTANCE, model: CATEGORY_DOCUMENT_MODEL, parentRelationshipRole: PARENT_ROLE },
				dataHolders: [
					...parentDataHolders,
					buildSelectedItemsDataHolder(extendParentActivityDescriptor)
				] as Activity.DataHolder[]
			}
		}
	};
	const dispatch = vi.fn();
	const next = vi.fn((action: unknown) => action);
	const store = { getState: () => state, dispatch };
	const action = RelationshipEngineActions.Events.onDraftingRowClicked({
		activityId: "parent",
		documentId,
		linkId,
		dataHolderDescriptor: { type: "selected", feature: "relationship", instanceId: SELECTED_ITEMS_INSTANCE_ID }
	});

	onLinkRowClickedMiddleware(store as never)(next)(action);

	const captured = dispatch.mock.calls[0]?.[0] as CreatedActivityAction | undefined;

	if (!captured) {
		throw new Error("Expected onLinkRowClickedMiddleware to dispatch a create action for the reopened child");
	}

	return captured;
}

export async function resolveSeedForReopenedChild(
	reopenedActivity: Activity,
	parentDataHolders: Activity.DataHolder[]
): Promise<ChildData | undefined> {
	const state = {
		activities: {
			parent: {
				id: "parent",
				descriptor: { instance: PARENT_INSTANCE, model: CATEGORY_DOCUMENT_MODEL },
				dataHolders: parentDataHolders
			},
			[reopenedActivity.id]: reopenedActivity
		}
	};

	return (
		await expectSaga(resolveSeedFromParent, {
			activityId: reopenedActivity.id,
			targetDocRef: reopenedActivity.descriptor.instance,
			cdmName: CATEGORY_DOCUMENT_MODEL,
			duplicateLinkId: reopenedActivity.descriptor.selectedLinkId
		})
			.withState(state)
			.run()
	).returnValue;
}

export function parentDocumentGraphOf(parentDataHolders: Activity.DataHolder[]): DocumentGraph {
	const documentGraphDH = parentDataHolders.find(RelationshipEngineDataHolder.DocumentGraphDataHolder.isInstance);

	if (!documentGraphDH) {
		throw new Error("Expected parent data holders to carry a DocumentGraph data holder");
	}

	return documentGraphDH.data;
}

export function orphanedDocRefs(documentGraph: DocumentGraph): string[] {
	const referenced = new Set<string>();

	for (const link of Object.values(documentGraph.links.byId)) {
		for (const entity of link.linkRef.linkDescriptor.entities) {
			if (entity.docRef) {
				referenced.add(entity.docRef);
			}
		}
	}

	return Object.keys(documentGraph.documents.byDocRef).filter(
		(docRef) => docRef !== DocumentGraph.ROOT_DOC_REF && !referenced.has(docRef)
	);
}

export function expectNoOrphans(documentGraph: DocumentGraph): void {
	expect(orphanedDocRefs(documentGraph)).toEqual([]);
}
