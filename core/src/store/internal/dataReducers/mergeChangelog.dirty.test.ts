// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { Activity, ReferencedModel } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";
import type { ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { RelationshipEngineActions } from "../actions.js";
import { RelationshipEngineDataHolder } from "../dataHolder.js";
import type { Changelog, DocumentGraph } from "../state.js";

import { handleMergeChangelog } from "./mergeChangelog.js";

interface TestMergePayload extends RelationshipEngineActions.Commands.MergeChangelogPayload {
	readonly modelsInScene: ReferencedModel.Instance[];
	readonly modelGraph: ModelGraph;
}

// Regression for the shared computeDirtyFromChanges helper: confirms mergeChangelog's
// already-correct exclusion (cdmRootComputed + subDocumentGraphAdded + inherited) is unchanged
// after both reducers adopted the shared helper.
describe("handleMergeChangelog — dirty via shared computeDirtyFromChanges", () => {
	test("stays not-dirty when only inherited entries are merged in", () => {
		const inheritedDocChanged: Changelog.DocChanged = {
			kind: "docChanged",
			documentModelName: "ChildModel",
			docRef: "child",
			path: [],
			value: "unchanged",
			inherited: true
		};

		const result = merge([inheritedDocChanged]);
		expect(changelogOf(result).dirty).toBe(false);
	});

	test("becomes dirty when a real user change is merged in", () => {
		const realDocChanged: Changelog.DocChanged = {
			kind: "docChanged",
			documentModelName: "ChildModel",
			docRef: "child",
			path: [],
			value: "edited"
		};

		const result = merge([realDocChanged]);
		expect(changelogOf(result).dirty).toBe(true);
	});
});

function merge(changes: Changelog.Change[]): Activity.DataHolder[] {
	const changelogHolder: RelationshipEngineDataHolder.ChangelogDataHolder = {
		descriptor: { type: "changelog", feature: "relationship" },
		data: { changes: [], checkpoints: [] },
		slices: {},
		dirty: false,
		loadingState: "loaded",
		savingState: "not_saved"
	};
	const documentGraphHolder: RelationshipEngineDataHolder.DocumentGraphDataHolder = {
		descriptor: { type: "document_graph", feature: "relationship" },
		data: {
			documents: {
				byDocRef: { root: { docRef: "root", document: {}, documentModelName: "RootModel", loadingState: "loaded" } }
			},
			links: { byId: {}, linkIdsByDocId: {} },
			changelogIndex: 0
		} satisfies DocumentGraph,
		slices: {},
		dirty: false,
		loadingState: "loaded",
		savingState: "not_saved"
	};

	const action: Action<TestMergePayload> = {
		type: "RelationshipEngine/Command/MERGE_CHANGELOG",
		payload: {
			activityId: "parent",
			childActivityId: "child",
			changes,
			modelsInScene: [],
			modelGraph: { documentModels: [], relationshipModels: [], composeDocumentModels: [] }
		}
	};

	return handleMergeChangelog([changelogHolder, documentGraphHolder], action);
}

function changelogOf(dataHolders: Activity.DataHolder[]): RelationshipEngineDataHolder.ChangelogDataHolder {
	const dataHolder = dataHolders.find(RelationshipEngineDataHolder.ChangelogDataHolder.isInstance);

	if (!dataHolder) {
		throw new Error("Expected a ChangelogDataHolder in the result");
	}

	return dataHolder;
}
