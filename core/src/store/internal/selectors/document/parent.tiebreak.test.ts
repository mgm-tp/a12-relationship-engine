// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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
