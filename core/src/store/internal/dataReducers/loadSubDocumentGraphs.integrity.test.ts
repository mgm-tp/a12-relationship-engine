// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// subDocumentGraphAdded stays non-dirtying and its DocumentGraphDataHolder write survives the outer setDataHolders merge.

import { test, expect, describe } from "vitest";

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import type { RelationshipEngineActions } from "../actions.js";
import { RelationshipEngineDataHolder } from "../dataHolder.js";
import type { Changelog, DocumentGraph } from "../state.js";

import { handleLoadSubDocumentGraphsDone } from "./loadSubDocumentGraphs.js";
import { handleSetDataHolders } from "./setDataHolders.js";

const ACTIVITY_ID = "activity";

function buildFragment(): Changelog.SubDocumentGraphAdded {
	return {
		kind: "subDocumentGraphAdded",
		relationshipModelName: "CategoryCategory",
		documents: {
			"parent-doc": {
				docRef: "parent-doc",
				document: { name: "Parent" },
				documentModelName: "ParentModel",
				loadingState: "loaded"
			}
		},
		links: []
	};
}

function buildDoneAction(
	fragment: Changelog.SubDocumentGraphAdded
): Action<ReturnType<typeof RelationshipEngineActions.Commands.loadSubDocumentGraphs.done>["payload"]> {
	return {
		type: "RelationshipEngine/Command/LOAD_SUB_DOCUMENT_GRAPHS_DONE",
		payload: {
			params: {
				activityId: ACTIVITY_ID,
				subtrees: [{ relationshipName: "CategoryCategory", docRef: "parent-doc", targetDocumentModel: "ParentModel" }],
				preserveLoadingState: true
			},
			result: { subtrees: [{ relationshipName: "CategoryCategory", projection: buildEmptyProjection(), fragment }] }
		}
	};
}

function buildEmptyProjection(): RelationshipEngineActions.Commands.LoadSubDocumentGraphs.SubtreeResult["projection"] {
	return {
		jsonrpc: "2.0",
		id: "subtree-CategoryCategory",
		result: { fullSize: 0, page: { pageNumber: 0, pageSize: 1 }, entries: [], links: [], otherResults: {} }
	};
}

function buildChangelogHolder(changes: Changelog.Change[]): RelationshipEngineDataHolder.ChangelogDataHolder {
	return {
		descriptor: { type: "changelog", feature: "relationship" },
		data: { changes, checkpoints: [] },
		slices: {},
		dirty: false,
		loadingState: "loaded",
		savingState: "not_saved"
	};
}

function buildDocumentGraphHolder(
	loadingState: Activity.DataHolder["loadingState"]
): RelationshipEngineDataHolder.DocumentGraphDataHolder {
	return {
		descriptor: { type: "document_graph", feature: "relationship" },
		data: {
			documents: { byDocRef: {} },
			links: { byId: {}, linkIdsByDocId: {} },
			changelogIndex: 0
		} satisfies DocumentGraph,
		slices: {},
		dirty: false,
		loadingState,
		savingState: "not_saved"
	};
}

function buildUnrelatedDocumentHolder(): Activity.DataHolder {
	return {
		descriptor: { type: "document", feature: "relationship" },
		data: {},
		slices: {},
		dirty: false,
		loadingState: "loading",
		savingState: "not_saved"
	};
}

function changelogOf(dataHolders: Activity.DataHolder[]): RelationshipEngineDataHolder.ChangelogDataHolder {
	const dataHolder = dataHolders.find(RelationshipEngineDataHolder.ChangelogDataHolder.isInstance);

	if (!dataHolder) {
		throw new Error("Expected a ChangelogDataHolder in the result");
	}

	return dataHolder;
}

function documentGraphOf(dataHolders: Activity.DataHolder[]): RelationshipEngineDataHolder.DocumentGraphDataHolder {
	const dataHolder = dataHolders.find(RelationshipEngineDataHolder.DocumentGraphDataHolder.isInstance);

	if (!dataHolder) {
		throw new Error("Expected a DocumentGraphDataHolder in the result");
	}

	return dataHolder;
}

describe("handleLoadSubDocumentGraphsDone — subDocumentGraphAdded does not mark the activity dirty", () => {
	test("the ChangelogDataHolder stays not-dirty after the fragment is appended", () => {
		const dataHolders = [buildChangelogHolder([]), buildDocumentGraphHolder("loading")];

		const result = handleLoadSubDocumentGraphsDone(dataHolders, buildDoneAction(buildFragment()));

		expect(changelogOf(result).dirty).toBe(false);
	});
});

describe("handleLoadSubDocumentGraphsDone — DocumentGraphDataHolder survives the outer load's setDataHolders merge", () => {
	test("a subsequent setDataHolders update for an unrelated descriptor does not clobber the inline write", () => {
		const dataHolders = [buildChangelogHolder([]), buildDocumentGraphHolder("loading")];
		const afterInlineFetch = handleLoadSubDocumentGraphsDone(dataHolders, buildDoneAction(buildFragment()));

		const afterOuterLoad = handleSetDataHolders(afterInlineFetch, {
			type: "RelationshipEngine/Command/SET_DATA_HOLDERS",
			payload: {
				activityId: ACTIVITY_ID,
				dataHolders: [{ ...buildUnrelatedDocumentHolder(), loadingState: "loaded" }]
			}
		});

		expect(documentGraphOf(afterOuterLoad).data.documents.byDocRef["parent-doc"]).toEqual(
			documentGraphOf(afterInlineFetch).data.documents.byDocRef["parent-doc"]
		);
		expect(documentGraphOf(afterOuterLoad).loadingState).toBe("loading");
	});
});
