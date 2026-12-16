// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expectSaga } from "redux-saga-test-plan";
import { vi, expect } from "vitest";

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import { ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";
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

	// The seed follows the child's model, so the test declares the hop: back along CategoryCategory.
	vi.spyOn(ClientModelSelectors, "modelByName").mockReturnValue(() => CHILD_CDM_STUB);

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

const CHILD_CDM_STUB = {
	header: { id: CATEGORY_DOCUMENT_MODEL, modelType: "document" },
	content: {
		modelRoot: {
			type: "Group",
			id: "root",
			name: "root",
			repeatability: 1,
			elements: [
				{
					type: "Group",
					id: "group_CategoryCategory",
					name: "CategoryCategory",
					repeatability: 1,
					annotations: [
						{ name: "cdm.relationship", value: "CategoryCategory" },
						{ name: "cdm.sourceRole", value: CHILD_ROLE },
						{ name: "cdm.targetRole", value: PARENT_ROLE },
						{ name: "cdm.targetDocumentModel", value: CATEGORY_DOCUMENT_MODEL }
					],
					elements: []
				}
			]
		}
	}
} as never;
