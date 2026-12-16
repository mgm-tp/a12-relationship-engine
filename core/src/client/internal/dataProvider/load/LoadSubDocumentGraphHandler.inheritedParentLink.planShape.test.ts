// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expectSaga } from "redux-saga-test-plan";
import { vi, test, expect, describe, afterEach } from "vitest";

import type { Activity, DataProvider } from "@com.mgmtp.a12.client/client-core";
import { ActivitySelectors, ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";
import type { ModelGraph, QueryJsonRpc2Response } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { QueryExecutionPlan } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import {
	type Changelog,
	ChangelogSelectors,
	DataHolderSelectors,
	DocumentGraphSelectors,
	ModelSelectors,
	type ParentLinkDescriptor,
	RelationshipEngineActions as Actions,
	type RelationshipEngineDataHolder
} from "../../../../store/index.js";

import { LoadSubDocumentGraphHandler } from "./LoadSubDocumentGraphHandler.js";

const ACTIVITY_ID = "test-activity";

const DESCRIPTOR: ParentLinkDescriptor = {
	parentInstance: "ParentModel/1",
	parentRelationshipName: "CategoryCategory",
	parentRelationshipRole: "parent"
};

// Mirrors the showcase's live CDM-rooted participant: "Contract-document" is ContractCDM's rootDocumentModelId, not its modelId.
const CDM_DESCRIPTOR: ParentLinkDescriptor = {
	parentInstance: "Contract-document/1",
	parentRelationshipName: "CoInsurer",
	parentRelationshipRole: "contract"
};
function buildRelationshipModel(id: string, characteristics: ReadonlyArray<{ role: string; documentModel: string }>) {
	return { header: { id }, content: { entityCharacteristics: characteristics } };
}

const MODEL_GRAPH: ModelGraph = {
	relationshipModels: [
		buildRelationshipModel("CategoryCategory", [
			{ role: "parent", documentModel: "CategoryModel" },
			{ role: "child", documentModel: "CategoryModel" }
		])
	]
} as ModelGraph;
const CDM_MODEL_GRAPH: ModelGraph = {
	relationshipModels: [
		buildRelationshipModel("CoInsurer", [
			{ role: "contract", documentModel: "Contract-document" },
			{ role: "businessPartner", documentModel: "BusinessPartner-document" }
		])
	],
	composeDocumentModels: [{ modelId: "ContractCDM", rootDocumentModelId: "Contract-document" }]
} as ModelGraph;
function buildInheritedLinkAdded(descriptor: ParentLinkDescriptor): Changelog.LinkAdded {
	return {
		kind: "linkAdded",
		linkId: "link-1",
		linkRef: {
			id: "link-1",
			linkDescriptor: {
				relationshipModel: descriptor.parentRelationshipName,
				entities: [
					{ role: descriptor.parentRelationshipRole, docRef: descriptor.parentInstance },
					{ role: "child", docRef: "ChildModel/1" }
				]
			}
		},
		inherited: true
	};
}

function buildDocumentGraphHolder(): RelationshipEngineDataHolder.DocumentGraphDataHolder {
	return {
		descriptor: { type: "document_graph", feature: "relationship" },
		data: { documents: { byDocRef: {} }, links: { byId: {}, linkIdsByDocId: {} }, changelogIndex: 0 },
		slices: {},
		dirty: false,
		loadingState: "loaded",
		savingState: "not_saved"
	};
}

function buildSelectedItemsHolder(relationshipName: string): RelationshipEngineDataHolder.SelectedItemsDataHolder {
	return { slices: { uiConfiguration: { relationshipName } } } as RelationshipEngineDataHolder.SelectedItemsDataHolder;
}

function stubSelectors(descriptor: ParentLinkDescriptor, modelGraph: ModelGraph = MODEL_GRAPH): void {
	vi.spyOn(ActivitySelectors, "activityPropById").mockReturnValue(() => descriptor);
	vi.spyOn(ChangelogSelectors, "changelog").mockReturnValue(() => ({
		changes: [buildInheritedLinkAdded(descriptor)],
		checkpoints: []
	}));
	vi.spyOn(DocumentGraphSelectors, "documentGraph").mockReturnValue(() => undefined);
	vi.spyOn(ModelSelectors, "isExcludeMode").mockReturnValue(() => true);
	vi.spyOn(ClientModelSelectors, "modelGraph").mockReturnValue(() => modelGraph);
	vi.spyOn(DataHolderSelectors, "selectedItemsDataHolders").mockReturnValue(() => [
		buildSelectedItemsHolder(descriptor.parentRelationshipName)
	]);
}

afterEach(() => {
	vi.restoreAllMocks();
});
async function runPlanFor(): Promise<QueryExecutionPlan[]> {
	const handler = new LoadSubDocumentGraphHandler();
	const params: DataProvider.LoadConfig = {
		activityId: ACTIVITY_ID,
		operation: "load",
		dataHolders: [buildDocumentGraphHolder()],
		details: {}
	};
	const result = await expectSaga(handler.planFor.bind(handler), params).run();

	return result.returnValue as QueryExecutionPlan[];
}

interface ProjectionRequest {
	readonly params: { readonly query: { readonly projectionName: string; readonly targetDocumentModel: string } };
}
function firstRequest(plan: QueryExecutionPlan): ProjectionRequest {
	return (plan.requests as unknown as ProjectionRequest[])[0];
}

test("canHandle claims the DocumentGraphDataHolder and passes everything else through as remaining", () => {
	const handler = new LoadSubDocumentGraphHandler();
	const dgHolder = buildDocumentGraphHolder();
	const otherHolder = {
		descriptor: {},
		slices: {},
		dirty: false,
		loadingState: "loaded",
		savingState: "not_saved"
	} as Activity.DataHolder;
	const result = handler.canHandle([otherHolder, dgHolder]);

	expect(result.handled).toEqual([dgHolder]);
	expect(result.remaining).toEqual([otherHolder]);
});
const PROJECTION_CASES: ReadonlyArray<[string, ParentLinkDescriptor, ModelGraph, string, string]> = [
	["a non-CDM participant (isCdm: false)", DESCRIPTOR, MODEL_GRAPH, "document", "CategoryModel"],
	[
		"a CDM-rooted participant (fetched flat, not via its CDM)",
		CDM_DESCRIPTOR,
		CDM_MODEL_GRAPH,
		"document",
		"Contract-document"
	]
];
describe("LoadSubDocumentGraphHandler.planFor — produced plan shape", () => {
	test("yields exactly one plan with an undefined dataHolder.data", async () => {
		stubSelectors(DESCRIPTOR);
		const plans = await runPlanFor();

		expect(plans).toHaveLength(1);
		const [plan] = plans;
		expect(plan.id).toBe(`subtree-${DESCRIPTOR.parentRelationshipName}`);
		expect(plan.requests).toHaveLength(1);
		expect(plan.dataHolder.data).toBeUndefined();
	});
	test.each(PROJECTION_CASES)("projects %s", async (_d, descriptor, graph, expectedProjection, expectedTarget) => {
		stubSelectors(descriptor, graph);
		const [plan] = await runPlanFor();

		expect(plan.id).toBe(`subtree-${descriptor.parentRelationshipName}`);
		expect(firstRequest(plan).params.query.projectionName).toBe(expectedProjection);
		expect(firstRequest(plan).params.query.targetDocumentModel).toBe(expectedTarget);
	});
	test("swallows a thrown guard/select error and returns no plan", async () => {
		vi.spyOn(ActivitySelectors, "activityPropById").mockImplementation(() => {
			throw new Error("boom");
		});

		expect(await runPlanFor()).toEqual([]);
	});
});
describe("LoadSubDocumentGraphHandler.planFor — applyResponse", () => {
	test("puts loadSubDocumentGraphs.done with the resolved fragment and preserveLoadingState: true", async () => {
		stubSelectors(DESCRIPTOR);
		const [plan] = await runPlanFor();
		const response = { result: { links: [], entries: [] } } as unknown as QueryJsonRpc2Response.DocumentGraphProjection;
		const result = await expectSaga(plan.applyResponse, [response], {}).run();

		expect(result.effects.put).toHaveLength(1);
		const { action } = result.effects.put[0].payload;
		const [subtree] = action.payload.params.subtrees;
		const [{ fragment }] = action.payload.result.subtrees;
		expect(action.type).toBe(Actions.Commands.loadSubDocumentGraphs.done.type);
		expect(action.payload.params.preserveLoadingState).toBe(true);
		expect(subtree.targetDocumentModel).toBe("CategoryModel");
		expect(fragment).toEqual({
			kind: "subDocumentGraphAdded",
			relationshipModelName: DESCRIPTOR.parentRelationshipName,
			documents: {},
			links: []
		});
	});
	test("puts loadSubDocumentGraphs.failed with preserveLoadingState: true and still returns [] on a malformed response", async () => {
		stubSelectors(DESCRIPTOR);
		const [plan] = await runPlanFor();
		const malformedResponse = {} as QueryJsonRpc2Response.DocumentGraphProjection;
		const result = await expectSaga(plan.applyResponse, [malformedResponse], {}).run();

		expect(result.effects.put).toHaveLength(1);
		const { action } = result.effects.put[0].payload;
		expect(action.type).toBe(Actions.Commands.loadSubDocumentGraphs.failed.type);
		expect(action.payload.params.preserveLoadingState).toBe(true);
		expect(result.returnValue).toEqual([]);
	});
});
