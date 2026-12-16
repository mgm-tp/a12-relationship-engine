// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// Covers ChangelogSelectors.draftingDocs' self-referencing docRef/role collision.

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { Changelog } from "../../state.js";

import { draftingDocs } from "./drafting.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "CategoryCategory";
const PARENT_ROLE = "ParentCategory";
const CHILD_ROLE = "ChildCategory";

type Entity = Relationship.LinkEntitySpec;

function makeLinkAdded(linkId: string, entities: Entity[]): Changelog.LinkAdded {
	return {
		kind: "linkAdded",
		linkId,
		linkRef: { id: linkId, linkDescriptor: { relationshipModel: RELATIONSHIP_MODEL, entities } }
	};
}

function docAdded(docRef: string): Changelog.DocAdded {
	return { kind: "docAdded", docRef, document: { docRef }, documentModelName: "CategoryDoc" };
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
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.draftingDocs.selfReferencing", () => {
	const state = stateWithChangelog([
		docAdded("root"),
		makeLinkAdded("irrelevant-collision-link-parent", [
			{ role: PARENT_ROLE, docRef: "root" },
			{ role: CHILD_ROLE, docRef: "other" }
		]),
		makeLinkAdded("irrelevant-collision-link-child", [
			{ role: CHILD_ROLE, docRef: "root" },
			{ role: PARENT_ROLE, docRef: "other" }
		]),
		// the genuine self-link that should own "root"'s linkId for this query (two distinct entities,
		// same docRef — the legitimate self-referencing case per linkParticipantPredicate.ts).
		makeLinkAdded("genuine-self-link", [
			{ role: PARENT_ROLE, docRef: "root" },
			{ role: CHILD_ROLE, docRef: "root" }
		])
	]);

	test("a drafted doc's owning linkId is not misattributed from an irrelevant link where the source entity itself holds the queried role", () => {
		const result = draftingDocs(ACTIVITY_ID, "root", RELATIONSHIP_MODEL, PARENT_ROLE)(state);

		expect(result).toEqual([
			{ docRef: "root", document: { docRef: "root" }, documentModelName: "CategoryDoc", linkId: "genuine-self-link" }
		]);
	});

	test("the same holds symmetrically for the opposite queried role", () => {
		const result = draftingDocs(ACTIVITY_ID, "root", RELATIONSHIP_MODEL, CHILD_ROLE)(state);

		expect(result).toEqual([
			{ docRef: "root", document: { docRef: "root" }, documentModelName: "CategoryDoc", linkId: "genuine-self-link" }
		]);
	});
});
