// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// Covers: ChangelogSelectors.draftingLinks — self-referencing (CategoryCategory-shaped) sourceDocRef wiring.

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { Changelog } from "../../state.js";

import { draftingLinks } from "./drafting.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "CategoryCategory";
const CHILD_ROLE = "ChildCategory";
const PARENT_ROLE = "ParentCategory";

type Entity = Relationship.LinkEntitySpec;

function makeLinkAdded(linkId: string, entities: Entity[]): Changelog.LinkAdded {
	const linkDescriptor: Relationship.LinkDescriptor = { relationshipModel: RELATIONSHIP_MODEL, entities };

	return {
		kind: "linkAdded",
		linkId,
		linkRef: { id: linkId, linkDescriptor },
		targetDocument: { snapshotOf: linkId },
		targetDocumentModelName: "CategoryDoc"
	};
}

function linkDeleted(linkId: string, entities: Entity[]): Changelog.LinkDeleted {
	const linkDescriptor: Relationship.LinkDescriptor = { relationshipModel: RELATIONSHIP_MODEL, entities };

	return { kind: "linkDeleted", linkId, linkRef: { id: linkId, linkDescriptor } };
}

function docAdded(docRef: string): Changelog.DocAdded {
	return { kind: "docAdded", docRef, document: {}, documentModelName: "CategoryDoc" };
}

function stateWithChangelog(changes: Changelog.Change[]): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				dataHolders: [
					{ descriptor: { type: "changelog", feature: "relationship" }, data: { changes, checkpoints: [] } }
				]
			}
		},
		models: {
			applicationModel: {},
			modelGraph: { documentModels: [], composeDocumentModels: [], relationshipModels: [] },
			models: {}
		}
	};
}

const AHI_ADDS_VIB: Entity[] = [
	{ role: CHILD_ROLE, docRef: "ahi" },
	{ role: PARENT_ROLE, docRef: "vib" }
];

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.draftingLinks.selfReferencing", () => {
	test("subject is never returned as its own drafting target", () => {
		const state = stateWithChangelog([makeLinkAdded("link-1", AHI_ADDS_VIB)]);

		expect(draftingLinks(ACTIVITY_ID, "ahi", RELATIONSHIP_MODEL, CHILD_ROLE)(state)).toEqual([]);
	});

	test("correct-role pane keeps the genuine target", () => {
		const state = stateWithChangelog([makeLinkAdded("link-1", AHI_ADDS_VIB)]);

		expect(draftingLinks(ACTIVITY_ID, "ahi", RELATIONSHIP_MODEL, PARENT_ROLE)(state)).toEqual([
			{
				linkId: "link-1",
				targetDocRef: "vib",
				targetDocument: { snapshotOf: "link-1" },
				targetDocumentModelName: "CategoryDoc"
			}
		]);
	});

	test("sourceDocRef wiring lock — differing source yields differing results", () => {
		const state = stateWithChangelog([makeLinkAdded("link-1", AHI_ADDS_VIB)]);

		expect(draftingLinks(ACTIVITY_ID, "ahi", RELATIONSHIP_MODEL, CHILD_ROLE)(state)).toEqual([]);
		expect(draftingLinks(ACTIVITY_ID, "vib", RELATIONSHIP_MODEL, CHILD_ROLE)(state)).toEqual([
			{
				linkId: "link-1",
				targetDocRef: "ahi",
				targetDocument: { snapshotOf: "link-1" },
				targetDocumentModelName: "CategoryDoc"
			}
		]);
	});

	test("widening contract preserved for sourceDocRef undefined", () => {
		const state = stateWithChangelog([makeLinkAdded("link-1", AHI_ADDS_VIB)]);

		expect(draftingLinks(ACTIVITY_ID, undefined, RELATIONSHIP_MODEL, CHILD_ROLE)(state)).toEqual([
			{
				linkId: "link-1",
				targetDocRef: "ahi",
				targetDocument: { snapshotOf: "link-1" },
				targetDocumentModelName: "CategoryDoc"
			}
		]);
	});

	test("non-participant source excludes the link", () => {
		const state = stateWithChangelog([makeLinkAdded("link-1", AHI_ADDS_VIB)]);

		expect(draftingLinks(ACTIVITY_ID, "other-doc", RELATIONSHIP_MODEL, CHILD_ROLE)(state)).toEqual([]);
	});

	test("genuine self-link is not a false negative", () => {
		const selfLinkEntities: Entity[] = [
			{ role: PARENT_ROLE, docRef: "cat2" },
			{ role: CHILD_ROLE, docRef: "cat2" }
		];
		const state = stateWithChangelog([makeLinkAdded("link-1", selfLinkEntities)]);

		expect(draftingLinks(ACTIVITY_ID, "cat2", RELATIONSHIP_MODEL, CHILD_ROLE)(state)).toEqual([
			{
				linkId: "link-1",
				targetDocRef: "cat2",
				targetDocument: { snapshotOf: "link-1" },
				targetDocumentModelName: "CategoryDoc"
			}
		]);
	});

	test("entity-order permutation yields identical results", () => {
		const reversedEntities: Entity[] = [
			{ role: PARENT_ROLE, docRef: "vib" },
			{ role: CHILD_ROLE, docRef: "ahi" }
		];
		const state = stateWithChangelog([makeLinkAdded("link-1", reversedEntities)]);

		expect(draftingLinks(ACTIVITY_ID, "ahi", RELATIONSHIP_MODEL, CHILD_ROLE)(state)).toEqual([]);
		expect(draftingLinks(ACTIVITY_ID, "ahi", RELATIONSHIP_MODEL, PARENT_ROLE)(state)).toEqual([
			{
				linkId: "link-1",
				targetDocRef: "vib",
				targetDocument: { snapshotOf: "link-1" },
				targetDocumentModelName: "CategoryDoc"
			}
		]);
	});

	test("adjacent filters still hold under a defined sourceDocRef", () => {
		const deletedLinkState = stateWithChangelog([
			makeLinkAdded("link-1", AHI_ADDS_VIB),
			linkDeleted("link-1", AHI_ADDS_VIB)
		]);

		expect(draftingLinks(ACTIVITY_ID, "ahi", RELATIONSHIP_MODEL, PARENT_ROLE)(deletedLinkState)).toEqual([]);

		const docAddedCoveredState = stateWithChangelog([docAdded("vib"), makeLinkAdded("link-1", AHI_ADDS_VIB)]);

		expect(draftingLinks(ACTIVITY_ID, "ahi", RELATIONSHIP_MODEL, PARENT_ROLE)(docAddedCoveredState)).toEqual([]);
	});
});
