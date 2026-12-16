// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// Covers: ChangelogSelectors.addedLinks — self-referencing (CategoryCategory-shaped) direction leak.

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { Changelog } from "../../state.js";

import { addedLinks } from "./selectionState.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "CategoryCategory";
const CHILD_ROLE = "ChildCategory";
const PARENT_ROLE = "ParentCategory";

type Entity = Relationship.LinkEntitySpec;

function makeLinkAdded(linkId: string, entities: Entity[]): Changelog.LinkAdded {
	return {
		kind: "linkAdded",
		linkId,
		linkRef: { id: linkId, linkDescriptor: { relationshipModel: RELATIONSHIP_MODEL, entities } }
	};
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

const ROOT_ADDS_CHILD: Entity[] = [
	{ role: PARENT_ROLE, docRef: "root" },
	{ role: CHILD_ROLE, docRef: "child" }
];

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.selectionState.selfReferencing", () => {
	test("source occupying the queried role does not leak the opposite-direction link into addedLinks", () => {
		const state = stateWithChangelog([makeLinkAdded("link-1", ROOT_ADDS_CHILD)]);

		expect(addedLinks(ACTIVITY_ID, "root", RELATIONSHIP_MODEL, PARENT_ROLE)(state)).toEqual([]);
	});

	test("opposite direction, same collision shape, also does not leak", () => {
		const state = stateWithChangelog([makeLinkAdded("link-1", ROOT_ADDS_CHILD)]);

		expect(addedLinks(ACTIVITY_ID, "child", RELATIONSHIP_MODEL, CHILD_ROLE)(state)).toEqual([]);
	});

	test("correct-role pane still keeps the genuine target", () => {
		const state = stateWithChangelog([makeLinkAdded("link-1", ROOT_ADDS_CHILD)]);

		expect(addedLinks(ACTIVITY_ID, "root", RELATIONSHIP_MODEL, CHILD_ROLE)(state).map((r) => r.linkId)).toEqual([
			"link-1"
		]);
	});
});
