// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// Covers LinkSelectors.links against the actually observable surface of defect 5: a genuinely
// self-referential relationship shape (both roles share a document model, precedent:
// CategoryCategory.json) queried WITH a targetRole that only the source entity itself holds.
// Previously this wrongly matched (the source was misreported as its own target).

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { DocumentGraph } from "../../state.js";

import { links } from "./links.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "CategoryCategory";
const PARENT_ROLE = "ParentCategory";
const CHILD_ROLE = "ChildCategory";

function makeLinkRef(id: string, entities: Relationship.LinkEntitySpec[]): Relationship.LinkRef {
	return { id, linkDescriptor: { relationshipModel: RELATIONSHIP_MODEL, entities } };
}

function stateWith(documentGraph: DocumentGraph): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				dataHolders: [{ descriptor: { type: "document_graph", feature: "relationship" }, data: documentGraph }]
			}
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.link.links (self-referential)", () => {
	const documentGraph: DocumentGraph = {
		documents: { byDocRef: {} },
		links: {
			byId: {
				"link-1": {
					linkRef: makeLinkRef("link-1", [
						{ role: PARENT_ROLE, docRef: "cat-1" },
						{ role: CHILD_ROLE, docRef: "cat-2" }
					])
				}
			},
			linkIdsByDocId: { "cat-1": ["link-1"], "cat-2": ["link-1"] }
		},
		changelogIndex: 0
	};

	test("excludes the link when only the source entity itself holds the requested targetRole", () => {
		const result = links(ACTIVITY_ID, "cat-1", RELATIONSHIP_MODEL, PARENT_ROLE)(stateWith(documentGraph));

		expect(result).toEqual([]);
	});

	test("control: matches when a distinct entity holds the requested targetRole", () => {
		const result = links(ACTIVITY_ID, "cat-1", RELATIONSHIP_MODEL, CHILD_ROLE)(stateWith(documentGraph));

		expect(result.map(([linkRef]) => linkRef?.id)).toEqual(["link-1"]);
	});
});
