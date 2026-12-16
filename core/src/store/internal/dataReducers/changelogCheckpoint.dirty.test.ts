// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { Activity, ReferencedModel } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";
import type { ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { RelationshipEngineActions } from "../actions.js";
import { RelationshipEngineDataHolder } from "../dataHolder.js";
import type { Changelog } from "../state.js";
import type { DocumentGraph } from "../state.js";

import { handleResolveChangelogCheckpoint } from "./changelogCheckpoint.js";

interface TestResolvePayload extends RelationshipEngineActions.Commands.ResolveChangelogCheckpointPayload {
	readonly modelsInScene: ReferencedModel.Instance[];
	readonly modelGraph: ModelGraph;
}

// Defect-11 repro (internal-changelog-document-graph.adoc:52): an inherited-only changelog must
// stay not-dirty across a checkpoint rollback, matching mergeChangelog's already-correct rule.
describe("handleResolveChangelogCheckpoint — dirty alignment with mergeChangelog", () => {
	test("dirty stays false when only an inherited entry survives rollback", () => {
		const inheritedLinkAdded: Changelog.LinkAdded = {
			kind: "linkAdded",
			linkId: "parent-link",
			linkRef: {
				id: "parent-link",
				linkDescriptor: {
					relationshipModel: "ParentRelationship",
					entities: [
						{ role: "source", docRef: "root" },
						{ role: "target", docRef: "child" }
					]
				}
			},
			inherited: true
		};

		const result = rollback([inheritedLinkAdded], { id: "cp1", scope: "detachedRepeat", changeCount: 1, createdAt: 1 });

		expect(changelogOf(result).dirty).toBe(false);
		expect(documentGraphOf(result)).toBeDefined();
	});
});

function rollback(changes: Changelog.Change[], checkpoint: Changelog.Checkpoint): Activity.DataHolder[] {
	const changelogHolder: RelationshipEngineDataHolder.ChangelogDataHolder = {
		descriptor: { type: "changelog", feature: "relationship" },
		data: { changes, checkpoints: [checkpoint] },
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

	const action: Action<TestResolvePayload> = {
		type: "RelationshipEngine/Command/RESOLVE_CHANGELOG_CHECKPOINT",
		payload: {
			activityId: "activity",
			checkpointId: checkpoint.id,
			scope: checkpoint.scope,
			outcome: "rollback",
			modelsInScene: [],
			modelGraph: { documentModels: [], relationshipModels: [], composeDocumentModels: [] }
		}
	};

	return handleResolveChangelogCheckpoint([changelogHolder, documentGraphHolder], action);
}

function changelogOf(dataHolders: Activity.DataHolder[]): RelationshipEngineDataHolder.ChangelogDataHolder {
	const dataHolder = dataHolders.find(RelationshipEngineDataHolder.ChangelogDataHolder.isInstance);

	if (!dataHolder) {
		throw new Error("Expected a ChangelogDataHolder in the result");
	}

	return dataHolder;
}

function documentGraphOf(dataHolders: Activity.DataHolder[]): DocumentGraph {
	const dataHolder = dataHolders.find(RelationshipEngineDataHolder.DocumentGraphDataHolder.isInstance);

	if (!dataHolder) {
		throw new Error("Expected a DocumentGraphDataHolder in the result");
	}

	return dataHolder.data;
}
