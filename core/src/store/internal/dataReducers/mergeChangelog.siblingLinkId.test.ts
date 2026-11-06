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
import { test, expect, describe } from "vitest";

import { type Activity, type ReferencedModel, NEW_INSTANCE_IDENTIFIER } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";
import type { ModelGraph, RelationshipModel } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { buildMergeChanges } from "../../../client/internal/dataProvider/save/handleMergeSave.js";
import type { SaveState } from "../../../client/internal/dataProvider/save/types.js";
import type { RelationshipEngineActions } from "../actions.js";
import { RelationshipEngineDataHolder } from "../dataHolder.js";
import { Changelog } from "../state.js";

import { handleInitDataHolders } from "./initDataHolders.js";
import { handleMergeChangelog } from "./mergeChangelog.js";

// Shipped `add-child-category` collision: siblings share `NEW_INSTANCE_IDENTIFIER`, routed through
// `buildMergeChanges`.
const RELATIONSHIP_NAME = "CategoryCategory";
const PARENT_ROLE = "ParentCategory";
const CHILD_ROLE = "ChildCategory";
const CATEGORY_DOCUMENT_MODEL = "Category-document";
const PARENT_INSTANCE = "Category-document/1";
type WithSceneModels<T> = T & { modelsInScene: ReferencedModel.Instance[]; modelGraph: ModelGraph };

describe("sibling child-activity id uniqueness across merges (defect 10 regression)", () => {
	test("two sibling 'Add Child' condense+remap merges yield distinct linkIds, docRefs, and target docRefs", async () => {
		const child1Changes = await buildChildMergeChanges("child-1");
		const child2Changes = await buildChildMergeChanges("child-2");
		let parentDataHolders = buildParentDataHolders();
		parentDataHolders = handleMergeChangelog(parentDataHolders, buildMergeAction(child1Changes));
		parentDataHolders = handleMergeChangelog(parentDataHolders, buildMergeAction(child2Changes));
		const parentChangelogHolder = parentDataHolders.find(RelationshipEngineDataHolder.ChangelogDataHolder.isInstance);
		const changes = parentChangelogHolder?.data.changes ?? [];
		const linkAddedEntries = changes.filter(Changelog.LinkAdded.isInstance);
		const docAddedEntries = changes.filter(Changelog.DocAdded.isInstance);
		expect(linkAddedEntries).toHaveLength(2);
		expect(linkAddedEntries[0]?.linkId).not.toBe(linkAddedEntries[1]?.linkId);
		expect(docAddedEntries).toHaveLength(2);
		expect(docAddedEntries[0]?.docRef).not.toBe(docAddedEntries[1]?.docRef);
		expect(targetDocRefOf(linkAddedEntries[0]!)).not.toBe(targetDocRefOf(linkAddedEntries[1]!));
	});
});

function targetDocRefOf(linkAdded: Changelog.LinkAdded): string | undefined {
	return linkAdded.linkRef.linkDescriptor.entities.find((e) => e.role === CHILD_ROLE)?.docRef;
}

function buildModelGraph(): ModelGraph {
	const relationshipModel: RelationshipModel = {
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
	};

	return { documentModels: [], composeDocumentModels: [], relationshipModels: [relationshipModel] };
}

/** Seeds a child activity's inherited `linkAdded`, then runs it through the real condense+remap step. */
async function buildChildMergeChanges(childActivityId: string): Promise<Changelog.Change[]> {
	const initAction: Action<WithSceneModels<RelationshipEngineActions.Commands.InitDataHoldersPayload>> = {
		type: "RelationshipEngine/Command/INIT_DATA_HOLDERS",
		payload: { activityId: childActivityId, instances: [], modelsInScene: [], modelGraph: buildModelGraph() }
	};
	const defaultDataHolder: Activity.DataHolder = {
		descriptor: {
			instance: NEW_INSTANCE_IDENTIFIER,
			parentInstance: PARENT_INSTANCE,
			parentRelationshipName: RELATIONSHIP_NAME,
			parentRelationshipRole: PARENT_ROLE
		},
		slices: {},
		dirty: false,
		loadingState: "without",
		savingState: "not_saved"
	};
	const initResult = handleInitDataHolders([], initAction, defaultDataHolder);
	const changelogHolder = initResult.find(RelationshipEngineDataHolder.ChangelogDataHolder.isInstance);
	const linkAdded = changelogHolder?.data.changes.find(Changelog.LinkAdded.isInstance);

	if (!linkAdded) {
		throw new Error("Expected handleInitDataHolders to seed an inherited linkAdded entry");
	}

	// Mirrors `mergeableChanges`: the injection survives with `inherited` cleared.
	const mergeableLinkAdded: Changelog.LinkAdded = { ...linkAdded, inherited: undefined };
	const saveState: Extract<SaveState, { kind: "merge" }> = {
		kind: "merge",
		activityId: childActivityId,
		parentActivityId: "parent",
		changes: [mergeableLinkAdded]
	};
	const documentGraphHolder: RelationshipEngineDataHolder.DocumentGraphDataHolder = {
		descriptor: { feature: "relationship", type: "document_graph" },
		data: {
			documents: {
				byDocRef: {
					[NEW_INSTANCE_IDENTIFIER]: {
						docRef: NEW_INSTANCE_IDENTIFIER,
						document: {},
						documentModelName: CATEGORY_DOCUMENT_MODEL,
						loadingState: "loaded"
					}
				}
			},
			links: { byId: {}, linkIdsByDocId: {} },
			changelogIndex: 0
		},
		slices: {},
		dirty: false,
		loadingState: "loaded",
		savingState: "not_saved"
	};
	const childState = {
		activities: {
			[childActivityId]: {
				id: childActivityId,
				descriptor: { instance: NEW_INSTANCE_IDENTIFIER, model: CATEGORY_DOCUMENT_MODEL },
				dataHolders: [documentGraphHolder]
			}
		}
	};

	return (await expectSaga(buildMergeChanges, saveState).withState(childState).run()).returnValue;
}

function buildParentDataHolders(): Activity.DataHolder[] {
	const changelogHolder: RelationshipEngineDataHolder.ChangelogDataHolder = {
		descriptor: { feature: "relationship", type: "changelog" },
		data: { changes: [], checkpoints: [] },
		slices: {},
		dirty: false,
		loadingState: "without",
		savingState: "not_saved"
	};
	const documentGraphHolder: RelationshipEngineDataHolder.DocumentGraphDataHolder = {
		descriptor: { feature: "relationship", type: "document_graph" },
		data: { documents: { byDocRef: {} }, links: { byId: {}, linkIdsByDocId: {} }, changelogIndex: 0 },
		slices: {},
		dirty: false,
		loadingState: "missing",
		savingState: "not_saved"
	};

	return [changelogHolder, documentGraphHolder];
}

function buildMergeAction(
	childChanges: Changelog.Change[]
): Action<WithSceneModels<RelationshipEngineActions.Commands.MergeChangelogPayload>> {
	return {
		type: "RelationshipEngine/Command/MERGE_CHANGELOG",
		payload: {
			activityId: "parent",
			childActivityId: "child",
			changes: childChanges,
			modelsInScene: [],
			modelGraph: buildModelGraph()
		}
	};
}
