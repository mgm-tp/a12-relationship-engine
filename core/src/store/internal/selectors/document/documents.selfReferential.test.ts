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

// Regression guard, not a defect-5 reproduction: DocumentSelectors.documents is provably immune to
// the source/target distinctness bug in every input shape, because it never relies on the
// participant predicate to distinguish source from target in the first place — the predicate
// (documents.ts:98) only decides whether a link matches the relationship/role filters; the
// anchor-exclusion loop (documents.ts:102-104) then separately drops any entity sharing the
// anchor's docRef. This file confirms the predicate switch changed nothing about that
// anchor-exclusion contract for a genuinely self-referential relationship shape (both roles share a
// document model, precedent: CategoryCategory.json), including the degenerate same-docRef self-link.

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { DocumentGraph } from "../../state.js";
import type { LoadedDocument } from "../documentGraph/utils.js";

import { documents } from "./documents.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "CategoryCategory";
const PARENT_ROLE = "ParentCategory";
const CHILD_ROLE = "ChildCategory";

function makeLinkRef(id: string, entities: Relationship.LinkEntitySpec[]): Relationship.LinkRef {
	return { id, linkDescriptor: { relationshipModel: RELATIONSHIP_MODEL, entities } };
}

function loadedDocument(docRef: string, document: LoadedDocument["document"]): DocumentGraph.Document {
	return { docRef, document, documentModelName: "Category-document", loadingState: "loaded" };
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

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.document.documents (self-referential, no targetRole)", () => {
	test("returns the other participant's docRef regardless of its role when no targetRole is given", () => {
		const documentGraph: DocumentGraph = {
			documents: {
				byDocRef: {
					"cat-1": loadedDocument("cat-1", { name: "parent" }),
					"cat-2": loadedDocument("cat-2", { name: "child" })
				}
			},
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

		expect(documents(ACTIVITY_ID, "cat-1", RELATIONSHIP_MODEL)(stateWith(documentGraph))).toEqual([{ name: "child" }]);
		expect(documents(ACTIVITY_ID, "cat-2", RELATIONSHIP_MODEL)(stateWith(documentGraph))).toEqual([{ name: "parent" }]);
	});

	test("excludes the anchor from its own results even in a degenerate self-link (same docRef on both roles)", () => {
		const documentGraph: DocumentGraph = {
			documents: { byDocRef: { "cat-1": loadedDocument("cat-1", { name: "self-linked" }) } },
			links: {
				byId: {
					"link-1": {
						linkRef: makeLinkRef("link-1", [
							{ role: PARENT_ROLE, docRef: "cat-1" },
							{ role: CHILD_ROLE, docRef: "cat-1" }
						])
					}
				},
				linkIdsByDocId: { "cat-1": ["link-1"] }
			},
			changelogIndex: 0
		};

		expect(documents(ACTIVITY_ID, "cat-1", RELATIONSHIP_MODEL)(stateWith(documentGraph))).toEqual([]);
	});
});
