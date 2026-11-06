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
import { vi, test, expect, describe, afterEach } from "vitest";

import type { Activity, DataProvider } from "@com.mgmtp.a12.client/client-core";
import { ActivitySelectors, ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";
import type { ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { QueryExecutionPlan } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import {
	type Changelog,
	type DocumentGraph,
	ChangelogSelectors,
	DocumentGraphSelectors,
	ModelSelectors,
	type ParentLinkDescriptor,
	type RelationshipEngineDataHolder
} from "../../../../store/index.js";

import { findInheritedParentLink, LoadSubDocumentGraphHandler } from "./LoadSubDocumentGraphHandler.js";

const ACTIVITY_ID = "test-activity";

const DESCRIPTOR: ParentLinkDescriptor = {
	parentInstance: "ParentModel/1",
	parentRelationshipName: "CategoryCategory",
	parentRelationshipRole: "parent"
};

const MODEL_GRAPH: ModelGraph = {
	relationshipModels: [
		{
			header: { id: "CategoryCategory" },
			content: {
				entityCharacteristics: [
					{ role: "parent", documentModel: "CategoryModel" },
					{ role: "child", documentModel: "CategoryModel" }
				]
			}
		}
	]
} as ModelGraph;

function buildInheritedLinkAdded(overrides: Partial<Changelog.LinkAdded> = {}): Changelog.LinkAdded {
	return {
		kind: "linkAdded",
		linkId: "link-1",
		linkRef: {
			id: "link-1",
			linkDescriptor: {
				relationshipModel: "CategoryCategory",
				entities: [
					{ role: "parent", docRef: "ParentModel/1" },
					{ role: "child", docRef: "ChildModel/1" }
				]
			}
		},
		inherited: true,
		...overrides
	};
}

type LinkEntities = Changelog.LinkAdded["linkRef"]["linkDescriptor"]["entities"];
function withLinkDescriptor(relationshipModel: string, entities: LinkEntities) {
	return buildInheritedLinkAdded({ linkRef: { id: "link-1", linkDescriptor: { relationshipModel, entities } } });
}

const PREDICATE_NEGATIVES: ReadonlyArray<[string, Changelog.Change[]]> = [
	["there is no linkAdded in the changes", [{ kind: "linkDeleted" } as Changelog.Change]],
	["the linkAdded is present but not inherited", [buildInheritedLinkAdded({ inherited: false })]],
	[
		"the relationship model does not match",
		[
			withLinkDescriptor("OtherRelationship", [
				{ role: "parent", docRef: "ParentModel/1" },
				{ role: "child", docRef: "ChildModel/1" }
			])
		]
	],
	[
		"the entities do not carry parentInstance at parentRelationshipRole",
		[
			withLinkDescriptor("CategoryCategory", [
				{ role: "parent", docRef: "OtherParent/1" },
				{ role: "child", docRef: "ChildModel/1" }
			])
		]
	],
	[
		"the parentInstance is carried at the wrong role",
		[
			withLinkDescriptor("CategoryCategory", [
				{ role: "child", docRef: "ParentModel/1" },
				{ role: "parent", docRef: "ChildModel/1" }
			])
		]
	]
];

describe("findInheritedParentLink — predicate negatives", () => {
	test("matches even when the entry already carries a targetDocument snapshot", () => {
		const change = buildInheritedLinkAdded({ targetDocument: {}, targetDocumentModelName: "CategoryModel" });
		expect(findInheritedParentLink(DESCRIPTOR, [change])).toBe(change);
	});

	test.each(PREDICATE_NEGATIVES)("returns undefined when %s", (_description, changes) => {
		expect(findInheritedParentLink(DESCRIPTOR, changes)).toBeUndefined();
	});
});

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

function buildParams(dataHolders: Activity.DataHolder[]): DataProvider.LoadConfig {
	return { activityId: ACTIVITY_ID, operation: "load", dataHolders, details: {} };
}

interface StubOptions {
	readonly descriptor?: unknown;
	readonly changes?: readonly Changelog.Change[];
	readonly graph?: DocumentGraph;
	readonly excludeMode?: boolean;
	readonly modelGraph?: ModelGraph;
}

function stubSelectors(options: StubOptions): void {
	vi.spyOn(ActivitySelectors, "activityPropById").mockReturnValue(() => options.descriptor);
	vi.spyOn(ChangelogSelectors, "changelog").mockReturnValue(() => ({
		changes: [...(options.changes ?? [buildInheritedLinkAdded()])],
		checkpoints: []
	}));
	vi.spyOn(DocumentGraphSelectors, "documentGraph").mockReturnValue(() => options.graph);
	vi.spyOn(ModelSelectors, "isExcludeMode").mockReturnValue(() => options.excludeMode ?? true);
	vi.spyOn(ClientModelSelectors, "modelGraph").mockReturnValue(() => options.modelGraph ?? MODEL_GRAPH);
}

afterEach(() => {
	vi.restoreAllMocks();
});

const DEFAULT_DATA_HOLDERS = [buildDocumentGraphHolder()];

async function runPlanFor(dataHolders: Activity.DataHolder[] = DEFAULT_DATA_HOLDERS): Promise<QueryExecutionPlan[]> {
	const handler = new LoadSubDocumentGraphHandler();
	const result = await expectSaga(handler.planFor.bind(handler), buildParams(dataHolders)).run();

	return result.returnValue as QueryExecutionPlan[];
}

describe("LoadSubDocumentGraphHandler.planFor — state-level rejections", () => {
	test("produces no plan when the descriptor is not a ParentLinkDescriptor", async () => {
		stubSelectors({ descriptor: {} });
		expect(await runPlanFor()).toEqual([]);
	});

	test("produces no plan when the Document Graph already has a loaded node for the parent", async () => {
		const loadedParent: DocumentGraph.Document = {
			docRef: DESCRIPTOR.parentInstance,
			loadingState: "loaded",
			document: {},
			documentModelName: "CategoryModel"
		};
		stubSelectors({
			descriptor: DESCRIPTOR,
			graph: {
				documents: { byDocRef: { [DESCRIPTOR.parentInstance]: loadedParent } },
				links: { byId: {}, linkIdsByDocId: {} },
				changelogIndex: 0
			}
		});

		expect(await runPlanFor()).toEqual([]);
	});

	test("produces no plan when the activity is not in exclude mode", async () => {
		stubSelectors({ descriptor: DESCRIPTOR, excludeMode: false });
		expect(await runPlanFor()).toEqual([]);
	});

	test("produces no plan when the participant document model cannot be resolved", async () => {
		stubSelectors({
			descriptor: DESCRIPTOR,
			modelGraph: { relationshipModels: [], documentModels: [], composeDocumentModels: [] } as ModelGraph
		});

		expect(await runPlanFor()).toEqual([]);
	});
});
