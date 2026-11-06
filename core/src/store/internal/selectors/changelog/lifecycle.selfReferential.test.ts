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
