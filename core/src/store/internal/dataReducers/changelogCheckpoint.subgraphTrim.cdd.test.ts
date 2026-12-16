// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { Model } from "@com.mgmtp.a12.client/client-core";
import type { Activity, ReferencedModel } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";
import type { ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { RelationshipEngineActions } from "../actions.js";
import type { RelationshipEngineDataHolder } from "../dataHolder.js";
import { DocumentGraph } from "../state.js";
import type { Changelog } from "../state.js";

import { handleResolveChangelogCheckpoint } from "./changelogCheckpoint.js";

interface TestResolvePayload extends RelationshipEngineActions.Commands.ResolveChangelogCheckpointPayload {
	readonly modelsInScene: ReferencedModel.Instance[];
	readonly modelGraph: ModelGraph;
}

interface RootCdd {
	readonly TargetGroup?: {
		readonly t_docRef: string;
	};
}

const CDM_NAME = "RootCdmModel";
const RELATIONSHIP_NAME = "TestRelationship";

// Every other checkpoint test passes `modelsInScene: []` and short-circuits before the CDD
// projection is ever exercised, so the CDD-invisibility half of the trim-immunity safety claim had
// zero coverage. This exercises that branch directly.
describe("handleResolveChangelogCheckpoint — CDD projection stays root-anchored across a trim-immune fragment", () => {
	test("rollback through toCdd traverses a surviving link but omits the orphaned fragment anchor and its nested document", () => {
		const changes = [buildLinkAdded("L0", "root", "docW"), buildFragment("docX", "docY")];
		const result = rollback(changes, buildCheckpoint(1));
		const resolvedDataHolder = result[2] as { data?: { document?: unknown } };
		const cdd = resolvedDataHolder.data?.document as RootCdd;
		const cddJson = JSON.stringify(cdd);

		expect(cdd.TargetGroup?.t_docRef).toBe("docW");
		expect(cdd.TargetGroup).not.toHaveProperty("NestedRelationship");
		expect(cddJson).not.toContain("docX");
		expect(cddJson).not.toContain("docY");
	});
});

function buildLinkAdded(linkId: string, sourceDocRef: string, targetDocRef: string): Changelog.LinkAdded {
	return {
		kind: "linkAdded",
		linkId,
		linkRef: {
			id: linkId,
			linkDescriptor: {
				relationshipModel: RELATIONSHIP_NAME,
				entities: [
					{ role: "source", docRef: sourceDocRef },
					{ role: "target", docRef: targetDocRef }
				]
			}
		}
	};
}

function buildFragment(anchorDocRef: string, nestedDocRef: string): Changelog.SubDocumentGraphAdded {
	return {
		kind: "subDocumentGraphAdded",
		relationshipModelName: "NestedRelationship",
		documents: {
			[nestedDocRef]: { docRef: nestedDocRef, document: {}, documentModelName: "NestedModel", loadingState: "loaded" }
		},
		links: [
			{
				linkRef: {
					id: `${anchorDocRef}-nested`,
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
	const rootDoc = { docRef: "root", document: {}, documentModelName: "RootModel", loadingState: "loaded" } as const;
	const cddDocRef = DocumentGraph.ROOT_DOC_REF;
	const cddDoc = { docRef: cddDocRef, document: {}, documentModelName: "CddModel", loadingState: "loaded" } as const;

	return {
		documents: { byDocRef: { root: rootDoc, [cddDocRef]: cddDoc } },
		links: { byId: {}, linkIdsByDocId: {} },
		changelogIndex: 0
	};
}

function buildRootDocumentModel(): DeepPartial<Model.DocumentAndValidationModel> {
	return {
		header: { id: CDM_NAME, modelType: "document" },
		content: {
			modelRoot: {
				id: "Root",
				name: "Root",
				type: "Group",
				repeatability: 1,
				elements: [
					{
						id: "TargetGroup",
						name: "TargetGroup",
						type: "Group",
						repeatability: 1,
						elements: [],
						annotations: [
							{ name: "cdm.relationship", value: RELATIONSHIP_NAME },
							{ name: "cdm.sourceRole", value: "source" },
							{ name: "cdm.targetRole", value: "target" },
							{ name: "cdm.targetDocumentModel", value: "DocWModel" }
						]
					}
				]
			}
		}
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
		slices: { cdmName: CDM_NAME },
		dirty: false,
		loadingState: "loaded",
		savingState: "not_saved"
	};
	const defaultDataHolder: Activity.DataHolder = {
		descriptor: { instance: "root" },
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
			modelsInScene: [{ loadingState: "loaded", model: buildRootDocumentModel() as Model.DocumentAndValidationModel }],
			modelGraph: { documentModels: [], relationshipModels: [], composeDocumentModels: [] }
		}
	};

	return handleResolveChangelogCheckpoint(
		[changelogHolder, documentGraphHolder, defaultDataHolder],
		action,
		defaultDataHolder
	);
}
