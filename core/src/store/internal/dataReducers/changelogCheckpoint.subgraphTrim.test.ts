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
import { isReachableFromRoot } from "../selectors/documentGraph/reachability.js";
import type { Changelog } from "../state.js";
import type { DocumentGraph } from "../state.js";

import { handleResolveChangelogCheckpoint } from "./changelogCheckpoint.js";

interface TestResolvePayload extends RelationshipEngineActions.Commands.ResolveChangelogCheckpointPayload {
	readonly modelsInScene: ReferencedModel.Instance[];
	readonly modelGraph: ModelGraph;
}

describe("handleResolveChangelogCheckpoint — subDocumentGraphAdded trim immunity", () => {
	test("a fragment straddling an open checkpoint survives rollback with its documents/links", () => {
		const changes = [buildLinkAdded("L1", "root", "docX"), buildFragment("docX", "docY")];
		const result = rollback(changes, buildCheckpoint(1));

		const dg = documentGraphOf(result);
		expect(dg.documents.byDocRef["docY"]?.loadingState).toBe("loaded");
		expect(dg.links.byId["L1"]).toBeDefined();
		expect(dg.links.byId["docX-nested"]).toBeDefined();
		expect(changelogOf(result).dirty).toBe(true);
	});

	test("a fragment already below the boundary still replays (control)", () => {
		const changes = [buildLinkAdded("L1", "root", "docX"), buildFragment("docX", "docY")];
		const result = rollback(changes, buildCheckpoint(2));

		const dg = documentGraphOf(result);
		expect(dg.documents.byDocRef["docY"]?.loadingState).toBe("loaded");
		expect(dg.links.byId["L1"]).toBeDefined();
	});

	test("checkpoint pushed before the linkAdded: rollback removes the trimmed link, orphaned subtree stays unreachable from root", () => {
		const changes = [
			buildLinkAdded("L0", "root", "docW"),
			buildLinkAdded("L1", "root", "docX"),
			buildFragment("docX", "docY")
		];
		const result = rollback(changes, buildCheckpoint(1));

		const dg = documentGraphOf(result);
		expect(dg.links.byId["L0"]).toBeDefined();
		expect(dg.links.byId["L1"]).toBeUndefined();
		expect(isReachableFromRoot(dg, "root", "docY")).toBe(false);
		expect(changelogOf(result).dirty).toBe(true);
	});
});

function buildLinkAdded(linkId: string, sourceDocRef: string, targetDocRef: string): Changelog.LinkAdded {
	return {
		kind: "linkAdded",
		linkId,
		linkRef: {
			id: linkId,
			linkDescriptor: {
				relationshipModel: "TestRelationship",
				entities: [
					{ role: "source", docRef: sourceDocRef },
					{ role: "target", docRef: targetDocRef }
				]
			}
		}
	};
}

function buildFragment(anchorDocRef: string, nestedDocRef: string): Changelog.SubDocumentGraphAdded {
	const nestedLinkId = `${anchorDocRef}-nested`;

	return {
		kind: "subDocumentGraphAdded",
		relationshipModelName: "NestedRelationship",
		documents: {
			[nestedDocRef]: { docRef: nestedDocRef, document: {}, documentModelName: "NestedModel", loadingState: "loaded" }
		},
		links: [
			{
				linkRef: {
					id: nestedLinkId,
					linkDescriptor: {
						relationshipModel: "NestedRelationship",
						entities: [
							{ role: "source", docRef: anchorDocRef },
							{ role: "target", docRef: nestedDocRef }
						]
					}
				}
			}
		]
	};
}

function buildCheckpoint(changeCount: number): Changelog.Checkpoint {
	return { id: "cp1", scope: "detachedRepeat", changeCount, createdAt: 1 };
}

function buildInitialDocumentGraph(): DocumentGraph {
	return {
		documents: {
			byDocRef: { root: { docRef: "root", document: {}, documentModelName: "RootModel", loadingState: "loaded" } }
		},
		links: { byId: {}, linkIdsByDocId: {} },
		changelogIndex: 0
	};
}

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
		data: buildInitialDocumentGraph(),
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
