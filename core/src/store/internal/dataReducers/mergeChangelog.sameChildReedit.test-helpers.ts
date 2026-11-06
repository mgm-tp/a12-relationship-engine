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

import { type Activity, type ReferencedModel, NEW_INSTANCE_IDENTIFIER } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";
import type { ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { buildMergeChanges } from "../../../client/internal/dataProvider/save/handleMergeSave.js";
import type { SaveState } from "../../../client/internal/dataProvider/save/types.js";
import type { RelationshipEngineActions } from "../actions.js";
import { RelationshipEngineDataHolder } from "../dataHolder.js";
import { Changelog } from "../state.js";

import { handleInitDataHolders } from "./initDataHolders.js";

export const RELATIONSHIP_NAME = "CategoryCategory";
export const PARENT_ROLE = "ParentCategory";
export const CHILD_ROLE = "ChildCategory";
export const CATEGORY_DOCUMENT_MODEL = "Category-document";
export const PARENT_INSTANCE = "Category-document/1";
export const FIRST_EDIT_DOCUMENT = { name: "first edit" };
export const SECOND_EDIT_DOCUMENT = { name: "second edit" };

export type WithSceneModels<T> = T & { modelsInScene: ReferencedModel.Instance[]; modelGraph: ModelGraph };
export type MergeSaveState = Extract<SaveState, { kind: "merge" }>;

export const MODEL_GRAPH: ModelGraph = {
	documentModels: [],
	composeDocumentModels: [],
	relationshipModels: [
		{
			header: { id: RELATIONSHIP_NAME, modelType: "relationship", modelVersion: "1" },
			content: {
				duplicatesAllowed: true,
				entityCharacteristics: [PARENT_ROLE, CHILD_ROLE].map((role) => ({
					role,
					documentModel: CATEGORY_DOCUMENT_MODEL,
					ordered: false,
					linkConstraints: { multiplicity: { unbounded: true } }
				}))
			}
		}
	]
};

export function targetDocRefOf(linkAdded: Changelog.LinkAdded): string | undefined {
	return linkAdded.linkRef.linkDescriptor.entities.find((e) => e.role === CHILD_ROLE)?.docRef;
}

/** Supplying `parentDataHolders` wires the parent activity into state so the child can resolve the parent's already-merged Document Graph. */
export async function runBuildMergeChanges(
	childActivityId: string,
	changes: Changelog.Change[],
	descriptor: Activity.Descriptor,
	docRef: string,
	document: object,
	parentDataHolders?: Activity.DataHolder[]
): Promise<Changelog.Change[]> {
	const saveState: MergeSaveState = { kind: "merge", activityId: childActivityId, parentActivityId: "parent", changes };
	const childState = {
		activities: {
			[childActivityId]: {
				id: childActivityId,
				descriptor,
				initiatingActivityId: parentDataHolders ? "parent" : undefined,
				dataHolders: [buildDocumentGraphHolder(docRef, document)]
			},
			...(parentDataHolders
				? {
						parent: {
							id: "parent",
							descriptor: { instance: PARENT_INSTANCE, model: CATEGORY_DOCUMENT_MODEL },
							dataHolders: parentDataHolders
						}
					}
				: {})
		}
	};

	return (await expectSaga(buildMergeChanges, saveState).withState(childState).run()).returnValue;
}

export async function buildAddFlowMergeChanges(
	childActivityId: string,
	parentDataHolders?: Activity.DataHolder[]
): Promise<Changelog.Change[]> {
	const initAction: Action<WithSceneModels<RelationshipEngineActions.Commands.InitDataHoldersPayload>> = {
		type: "RelationshipEngine/Command/INIT_DATA_HOLDERS",
		payload: { activityId: childActivityId, instances: [], modelsInScene: [], modelGraph: MODEL_GRAPH }
	};
	const descriptor: Activity.Descriptor = {
		instance: NEW_INSTANCE_IDENTIFIER,
		model: CATEGORY_DOCUMENT_MODEL,
		parentInstance: PARENT_INSTANCE,
		parentRelationshipName: RELATIONSHIP_NAME,
		parentRelationshipRole: PARENT_ROLE
	};
	// handleInitDataHolders only reads `defaultDataHolder.descriptor` — the rest is intentionally omitted.
	const defaultDataHolder: DeepPartial<Activity.DataHolder> = { descriptor };
	const linkAdded = handleInitDataHolders([], initAction, defaultDataHolder as Activity.DataHolder)
		.find(RelationshipEngineDataHolder.ChangelogDataHolder.isInstance)
		?.data.changes.find(Changelog.LinkAdded.isInstance);

	if (!linkAdded) {
		throw new Error("Expected handleInitDataHolders to seed an inherited linkAdded entry");
	}

	const mergeableLinkAdded: Changelog.LinkAdded = { ...linkAdded, inherited: undefined };

	return runBuildMergeChanges(
		childActivityId,
		[mergeableLinkAdded],
		descriptor,
		NEW_INSTANCE_IDENTIFIER,
		FIRST_EDIT_DOCUMENT,
		parentDataHolders
	);
}

// Only `descriptor` and `data` are read by `buildMergeChanges`/`DocumentSelectors.document`.
export function buildDocumentGraphHolder(
	docRef: string,
	document: object
): DeepPartial<RelationshipEngineDataHolder.DocumentGraphDataHolder> {
	return {
		descriptor: { feature: "relationship", type: "document_graph" },
		data: {
			documents: {
				byDocRef: { [docRef]: { docRef, document, documentModelName: CATEGORY_DOCUMENT_MODEL, loadingState: "loaded" } }
			},
			links: { byId: {}, linkIdsByDocId: {} },
			changelogIndex: 0
		}
	};
}

// `handleMergeChangelog` only reads `descriptor`/`data`, plus `slices.cdmName` on the document-graph holder.
export function buildParentDataHolders(): Activity.DataHolder[] {
	const changelogHolder: DeepPartial<RelationshipEngineDataHolder.ChangelogDataHolder> = {
		descriptor: { feature: "relationship", type: "changelog" },
		data: { changes: [], checkpoints: [] }
	};
	const documentGraphHolder: DeepPartial<RelationshipEngineDataHolder.DocumentGraphDataHolder> = {
		descriptor: { feature: "relationship", type: "document_graph" },
		data: { documents: { byDocRef: {} }, links: { byId: {}, linkIdsByDocId: {} }, changelogIndex: 0 },
		slices: {}
	};

	return [changelogHolder, documentGraphHolder] as Activity.DataHolder[];
}

export type MergeAction = Action<WithSceneModels<RelationshipEngineActions.Commands.MergeChangelogPayload>>;

export function buildMergeAction(childChanges: Changelog.Change[]): MergeAction {
	return {
		type: "RelationshipEngine/Command/MERGE_CHANGELOG",
		payload: {
			activityId: "parent",
			childActivityId: "child",
			changes: childChanges,
			modelsInScene: [],
			modelGraph: MODEL_GRAPH
		}
	};
}
