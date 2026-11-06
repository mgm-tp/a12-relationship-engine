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

// Covers: DocumentSelectors.parents

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { DocumentGraph } from "../../state.js";
import type { LoadedDocument } from "../documentGraph/utils.js";

import { parent } from "./parent.js";
import { parents } from "./parents.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP = "TestRelationship";
const ROLE = "parentRole";

function makeLinkRef(entities: Relationship.LinkEntitySpec[], relationshipModel = RELATIONSHIP): Relationship.LinkRef {
	return {
		id: "link-1",
		linkDescriptor: { relationshipModel, entities }
	};
}

function loadedDocument(docRef: string, document: LoadedDocument["document"]): DocumentGraph.Document {
	return { docRef, document, documentModelName: "M", loadingState: "loaded" };
}

function twoLinkGraph(
	firstParentDocRef: string,
	secondParentDocRef: string,
	secondRelationship: string
): DocumentGraph {
	const parentDocRefs = [...new Set([firstParentDocRef, secondParentDocRef])];

	return {
		documents: {
			byDocRef: Object.fromEntries(
				parentDocRefs.map((docRef) => [docRef, loadedDocument(docRef, { name: docRef.slice(-1) })])
			)
		},
		links: {
			byId: {
				"link-1": {
					linkRef: makeLinkRef([
						{ role: ROLE, docRef: firstParentDocRef },
						{ role: "childRole", docRef: "child-1" }
					])
				},
				"link-2": {
					linkRef: makeLinkRef(
						[
							{ role: "otherRole", docRef: secondParentDocRef },
							{ role: "childRole", docRef: "child-1" }
						],
						secondRelationship
					)
				}
			},
			linkIdsByDocId: { "child-1": ["link-1", "link-2"] }
		},
		changelogIndex: 0
	};
}

function stateWith(documentGraph?: DocumentGraph, rootDocRef?: string): object {
	const dataHolders: object[] = [];

	if (documentGraph) {
		dataHolders.push({ descriptor: { type: "document_graph", feature: "relationship" }, data: documentGraph });
	}

	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				descriptor: { type: "selected", feature: "relationship", instance: rootDocRef },
				dataHolders
			}
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.document.parents", () => {
	test("returns an empty array when the docRef has no links at all", () => {
		const documentGraph: DocumentGraph = {
			documents: { byDocRef: {} },
			links: { byId: {}, linkIdsByDocId: {} },
			changelogIndex: 0
		};

		const result = parents(ACTIVITY_ID, "child-1")(stateWith(documentGraph));

		expect(result).toEqual([]);
	});

	test("returns all direct parents across different relationships and roles", () => {
		const documentGraph = twoLinkGraph("parent-a", "parent-b", "OtherRelationship");

		const result = parents(ACTIVITY_ID, "child-1")(stateWith(documentGraph));

		expect(result).toEqual([{ name: "a" }, { name: "b" }]);
	});

	test("dedupes a parent document reached via two separate links", () => {
		const documentGraph = twoLinkGraph("parent-a", "parent-a", "OtherRelationship");

		const result = parents(ACTIVITY_ID, "child-1")(stateWith(documentGraph));

		expect(result).toEqual([{ name: "a" }]);
	});

	test("drops candidates that resolve to a docRef without a loaded document", () => {
		const documentGraph: DocumentGraph = {
			documents: {
				byDocRef: { "parent-a": { docRef: "parent-a", loadingState: "loading" } }
			},
			links: {
				byId: {
					"link-1": {
						linkRef: makeLinkRef([
							{ role: ROLE, docRef: "parent-a" },
							{ role: "childRole", docRef: "child-1" }
						])
					}
				},
				linkIdsByDocId: { "child-1": ["link-1"] }
			},
			changelogIndex: 0
		};

		const result = parents(ACTIVITY_ID, "child-1")(stateWith(documentGraph));

		expect(result).toEqual([]);
	});

	test("agrees with parent() on the resolved document when only one candidate matches", () => {
		const documentGraph: DocumentGraph = {
			documents: {
				byDocRef: { "parent-1": loadedDocument("parent-1", { name: "parent" }) }
			},
			links: {
				byId: {
					"link-1": {
						linkRef: makeLinkRef([
							{ role: ROLE, docRef: "parent-1" },
							{ role: "childRole", docRef: "child-1" }
						])
					}
				},
				linkIdsByDocId: { "child-1": ["link-1"] }
			},
			changelogIndex: 0
		};

		const broadResult = parents(ACTIVITY_ID, "child-1")(stateWith(documentGraph));
		const specificResult = parent(ACTIVITY_ID, "child-1", RELATIONSHIP, ROLE)(stateWith(documentGraph));

		expect(broadResult).toEqual([specificResult]);
	});

	test("returns the identical result reference on a second call with the same state reference", () => {
		const documentGraph = twoLinkGraph("parent-a", "parent-b", "OtherRelationship");
		const state = stateWith(documentGraph);

		const selector = parents(ACTIVITY_ID, "child-1");
		const first = selector(state);
		const second = selector(state);

		expect(second).toBe(first);
	});
});
