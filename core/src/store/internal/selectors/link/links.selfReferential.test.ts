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
