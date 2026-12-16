// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// Covers lifecycleStatesByDoc/lifecycleStatesByLink against the actually observable surface of
// defect 5: a genuinely self-referential relationship shape (both roles share a document model,
// precedent: CategoryCategory.json) queried WITH a targetRole that only the source entity itself
// holds. Previously the source docRef was misreported as its own target.

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { Changelog } from "../../state.js";

import { lifecycleStatesByDoc, lifecycleStatesByLink } from "./lifecycle.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "CategoryCategory";
const PARENT_ROLE = "ParentCategory";
const CHILD_ROLE = "ChildCategory";
const LINK_ID = "link-1";

function makeLinkRef(): Relationship.LinkRef {
	return {
		id: LINK_ID,
		linkDescriptor: {
			relationshipModel: RELATIONSHIP_MODEL,
			entities: [
				{ role: PARENT_ROLE, docRef: "cat-1" },
				{ role: CHILD_ROLE, docRef: "cat-2" }
			]
		}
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

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.lifecycle (self-referential)", () => {
	const linkAdded: Changelog.LinkAdded = { kind: "linkAdded", linkId: LINK_ID, linkRef: makeLinkRef() };
	const state = stateWithChangelog([linkAdded]);

	test("byDoc: reports no added target when only the source entity holds the requested targetRole", () => {
		const result = lifecycleStatesByDoc(ACTIVITY_ID, "cat-1", RELATIONSHIP_MODEL, PARENT_ROLE)(state);

		expect(result.added).toEqual([]);
	});

	test("byLink: agrees with byDoc — no link reported for the same self-referential query", () => {
		const result = lifecycleStatesByLink(ACTIVITY_ID, "cat-1", RELATIONSHIP_MODEL, PARENT_ROLE)(state);

		expect(result.added).toEqual([]);
	});

	test("control: byDoc reports the distinct target when targetRole is held by another entity", () => {
		const result = lifecycleStatesByDoc(ACTIVITY_ID, "cat-1", RELATIONSHIP_MODEL, CHILD_ROLE)(state);

		expect(result.added).toEqual(["cat-2"]);
	});

	test("control: byLink reports the link id when targetRole is held by another entity", () => {
		const result = lifecycleStatesByLink(ACTIVITY_ID, "cat-1", RELATIONSHIP_MODEL, CHILD_ROLE)(state);

		expect(result.added).toEqual([LINK_ID]);
	});
});
