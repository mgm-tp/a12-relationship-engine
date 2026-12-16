// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import type { RelationshipEngineActions } from "../actions.js";
import { RelationshipEngineDataHolder } from "../dataHolder.js";
import type { Changelog, DocumentGraph } from "../state.js";

import { handleLoadSubDocumentGraphsDone, handleLoadSubDocumentGraphsFailed } from "./loadSubDocumentGraphs.js";

describe("handleLoadSubDocumentGraphsDone", () => {
	test("preserveLoadingState: true appends the fragment and leaves a loading holder untouched", () => {
		const fragment = buildFragment();
		const dataHolders = [buildChangelogHolder([]), buildDocumentGraphHolder("loading")];

		const result = handleLoadSubDocumentGraphsDone(dataHolders, buildDoneAction(fragment, true));

		expect(changelogOf(result).data.changes).toEqual([fragment]);
		expect(documentGraphOf(result).loadingState).toBe("loading");
		expect(documentGraphOf(result).data.documents.byDocRef["parent-doc"]).toBeDefined();
	});

	test("preserveLoadingState absent keeps today's behaviour: resets a loading holder to loaded", () => {
		const fragment = buildFragment();
		const dataHolders = [buildChangelogHolder([]), buildDocumentGraphHolder("loading")];

		const result = handleLoadSubDocumentGraphsDone(dataHolders, buildDoneAction(fragment));

		expect(documentGraphOf(result).loadingState).toBe("loaded");
	});
});

describe("handleLoadSubDocumentGraphsFailed", () => {
	test("preserveLoadingState: true leaves a loading holder untouched", () => {
		const dataHolders = [buildDocumentGraphHolder("loading")];

		const result = handleLoadSubDocumentGraphsFailed(dataHolders, buildFailedAction(true));

		expect(result).toBe(dataHolders);
		expect(documentGraphOf(result).loadingState).toBe("loading");
	});

	test("preserveLoadingState absent keeps today's behaviour: resets a loading holder to error", () => {
		const dataHolders = [buildDocumentGraphHolder("loading")];

		const result = handleLoadSubDocumentGraphsFailed(dataHolders, buildFailedAction());

		expect(documentGraphOf(result).loadingState).toBe("error");
	});
});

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
	fragment: Changelog.SubDocumentGraphAdded,
	preserveLoadingState?: boolean
): Action<ReturnType<typeof RelationshipEngineActions.Commands.loadSubDocumentGraphs.done>["payload"]> {
	return {
		type: "RelationshipEngine/Command/LOAD_SUB_DOCUMENT_GRAPHS_DONE",
		payload: {
			params: {
				activityId: "activity",
				subtrees: [{ relationshipName: "CategoryCategory", docRef: "parent-doc", targetDocumentModel: "ParentModel" }],
				preserveLoadingState
			},
			result: {
				subtrees: [{ relationshipName: "CategoryCategory", projection: buildEmptyProjection(), fragment }]
			}
		}
	};
}

function buildFailedAction(
	preserveLoadingState?: boolean
): Action<ReturnType<typeof RelationshipEngineActions.Commands.loadSubDocumentGraphs.failed>["payload"]> {
	return {
		type: "RelationshipEngine/Command/LOAD_SUB_DOCUMENT_GRAPHS_FAILED",
		payload: {
			params: {
				activityId: "activity",
				subtrees: [{ relationshipName: "CategoryCategory", docRef: "parent-doc", targetDocumentModel: "ParentModel" }],
				preserveLoadingState
			},
			error: new Error("subtree fetch failed")
		}
	};
}

function buildEmptyProjection(): RelationshipEngineActions.Commands.LoadSubDocumentGraphs.SubtreeResult["projection"] {
	return {
		jsonrpc: "2.0",
		id: "subtree-CategoryCategory",
		result: {
			fullSize: 0,
			page: { pageNumber: 0, pageSize: 1 },
			entries: [],
			links: [],
			otherResults: {}
		}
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
