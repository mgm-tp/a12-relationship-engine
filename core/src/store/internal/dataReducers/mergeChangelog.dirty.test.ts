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
