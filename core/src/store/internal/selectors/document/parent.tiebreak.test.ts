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

// Covers: DocumentSelectors.parent (multi-candidate tiebreak and self-reference)

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { DocumentGraph } from "../../state.js";
import type { LoadedDocument } from "../documentGraph/utils.js";

import { parent } from "./parent.js";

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

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.document.parent", () => {
	test("with two candidates, the one reachable from rootDocRef wins", () => {
		const documentGraph: DocumentGraph = {
			documents: {
				byDocRef: {
					"parent-a": loadedDocument("parent-a", { name: "a" }),
					"parent-b": loadedDocument("parent-b", { name: "b" })
				}
			},
			links: {
				byId: {
					"link-1": {
						linkRef: makeLinkRef([
							{ role: ROLE, docRef: "parent-a" },
							{ role: "childRole", docRef: "child-1" }
						])
					},
					"link-2": {
						linkRef: makeLinkRef([
							{ role: ROLE, docRef: "parent-b" },
							{ role: "childRole", docRef: "child-1" }
						])
					},
					"root-link": {
						linkRef: makeLinkRef([
							{ role: "rootRole", docRef: "root-doc" },
							{ role: "otherRole", docRef: "parent-b" }
						])
					}
				},
				linkIdsByDocId: { "child-1": ["link-1", "link-2"], "root-doc": ["root-link"] }
			},
			changelogIndex: 0
		};

		const result = parent(ACTIVITY_ID, "child-1", RELATIONSHIP, ROLE)(stateWith(documentGraph, "root-doc"));

		expect(result).toEqual({ name: "b" });
	});

	test("with two candidates and no reachable one, the first match in iteration order wins", () => {
		const documentGraph: DocumentGraph = {
			documents: {
				byDocRef: {
					"parent-a": loadedDocument("parent-a", { name: "a" }),
					"parent-b": loadedDocument("parent-b", { name: "b" })
				}
			},
			links: {
				byId: {
					"link-1": {
						linkRef: makeLinkRef([
							{ role: ROLE, docRef: "parent-a" },
							{ role: "childRole", docRef: "child-1" }
						])
					},
					"link-2": {
						linkRef: makeLinkRef([
							{ role: ROLE, docRef: "parent-b" },
							{ role: "childRole", docRef: "child-1" }
						])
					}
				},
				linkIdsByDocId: { "child-1": ["link-1", "link-2"] }
			},
			changelogIndex: 0
		};

		const result = parent(ACTIVITY_ID, "child-1", RELATIONSHIP, ROLE)(stateWith(documentGraph, "unrelated-root"));

		expect(result).toEqual({ name: "a" });
	});

	test("self-referencing link (docRef on both role ends) returns the other entity, not the input docRef", () => {
		const documentGraph: DocumentGraph = {
			documents: {
				byDocRef: {
					"category-1": loadedDocument("category-1", { name: "self" }),
					"category-2": loadedDocument("category-2", { name: "sibling" })
				}
			},
			links: {
				byId: {
					"link-1": {
						linkRef: makeLinkRef([
							{ role: ROLE, docRef: "category-1" },
							{ role: ROLE, docRef: "category-2" }
						])
					}
				},
				linkIdsByDocId: { "category-1": ["link-1"], "category-2": ["link-1"] }
			},
			changelogIndex: 0
		};

		const result = parent(ACTIVITY_ID, "category-1", RELATIONSHIP, ROLE)(stateWith(documentGraph));

		expect(result).toEqual({ name: "sibling" });
	});
});
