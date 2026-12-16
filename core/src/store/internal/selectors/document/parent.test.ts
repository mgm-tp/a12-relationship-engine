// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// Covers: DocumentSelectors.parent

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
	test("returns undefined when the docRef has no links at all", () => {
		const documentGraph: DocumentGraph = {
			documents: { byDocRef: {} },
			links: { byId: {}, linkIdsByDocId: {} },
			changelogIndex: 0
		};

		const result = parent(ACTIVITY_ID, "child-1", RELATIONSHIP, ROLE)(stateWith(documentGraph));

		expect(result).toBeUndefined();
	});

	test("returns the parent document for a single matching link", () => {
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

		const result = parent(ACTIVITY_ID, "child-1", RELATIONSHIP, ROLE)(stateWith(documentGraph));

		expect(result).toEqual({ name: "parent" });
	});

	test("filters out links with a different relationshipModel", () => {
		const documentGraph: DocumentGraph = {
			documents: {
				byDocRef: { "parent-1": loadedDocument("parent-1", { name: "parent" }) }
			},
			links: {
				byId: {
					"link-1": {
						linkRef: makeLinkRef(
							[
								{ role: ROLE, docRef: "parent-1" },
								{ role: "childRole", docRef: "child-1" }
							],
							"OtherRelationship"
						)
					}
				},
				linkIdsByDocId: { "child-1": ["link-1"] }
			},
			changelogIndex: 0
		};

		const result = parent(ACTIVITY_ID, "child-1", RELATIONSHIP, ROLE)(stateWith(documentGraph));

		expect(result).toBeUndefined();
	});

	test("filters out entities with a different role", () => {
		const documentGraph: DocumentGraph = {
			documents: {
				byDocRef: { "parent-1": loadedDocument("parent-1", { name: "parent" }) }
			},
			links: {
				byId: {
					"link-1": {
						linkRef: makeLinkRef([
							{ role: "otherRole", docRef: "parent-1" },
							{ role: "childRole", docRef: "child-1" }
						])
					}
				},
				linkIdsByDocId: { "child-1": ["link-1"] }
			},
			changelogIndex: 0
		};

		const result = parent(ACTIVITY_ID, "child-1", RELATIONSHIP, ROLE)(stateWith(documentGraph));

		expect(result).toBeUndefined();
	});

	test("returns undefined when the parent docRef resolves but its document node is not loaded", () => {
		const documentGraph: DocumentGraph = {
			documents: {
				byDocRef: { "parent-1": { docRef: "parent-1", loadingState: "loading" } }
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

		const result = parent(ACTIVITY_ID, "child-1", RELATIONSHIP, ROLE)(stateWith(documentGraph));

		expect(result).toBeUndefined();
	});
});
