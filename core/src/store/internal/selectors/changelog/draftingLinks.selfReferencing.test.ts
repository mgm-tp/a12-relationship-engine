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
		models: { applicationModel: {}, models: {} }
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
