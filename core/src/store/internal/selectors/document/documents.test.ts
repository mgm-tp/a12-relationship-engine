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

// Covers: DocumentSelectors.documents

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { DocumentGraph } from "../../state.js";
import type { LoadedDocument } from "../documentGraph/utils.js";

import { documents } from "./documents.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "TestRel";
const SOURCE_ROLE = "source";
const TARGET_ROLE = "target";

function makeLinkRef(
	id: string,
	entities: Relationship.LinkEntitySpec[],
	relationshipModel = RELATIONSHIP_MODEL
): Relationship.LinkRef {
	return { id, linkDescriptor: { relationshipModel, entities } };
}

function loadedDocument(docRef: string, document: LoadedDocument["document"]): DocumentGraph.Document {
	return { docRef, document, documentModelName: "M", loadingState: "loaded" };
}

function stateWith(documentGraph?: DocumentGraph): object {
	const dataHolders: object[] = documentGraph
		? [{ descriptor: { type: "document_graph", feature: "relationship" }, data: documentGraph }]
		: [];

	return { activities: { [ACTIVITY_ID]: { id: ACTIVITY_ID, dataHolders } } };
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.document.documents", () => {
	test("returns an empty array when the document graph is absent", () => {
		expect(documents(ACTIVITY_ID, "src-1")(stateWith())).toEqual([]);
	});

	test("returns an empty array when sourceDocRef has no entry in linkIdsByDocId", () => {
		const documentGraph: DocumentGraph = {
			documents: { byDocRef: {} },
			links: { byId: {}, linkIdsByDocId: {} },
			changelogIndex: 0
		};

		expect(documents(ACTIVITY_ID, "src-1")(stateWith(documentGraph))).toEqual([]);
	});

	test("returns every direct neighbour deduplicated, in index order, when both filters are omitted", () => {
		const documentGraph: DocumentGraph = {
			documents: {
				byDocRef: {
					"tgt-1": loadedDocument("tgt-1", { name: "1" }),
					"tgt-2": loadedDocument("tgt-2", { name: "2" })
				}
			},
			links: {
				byId: {
					"link-1": {
						linkRef: makeLinkRef("link-1", [
							{ role: SOURCE_ROLE, docRef: "src-1" },
							{ role: TARGET_ROLE, docRef: "tgt-1" }
						])
					},
					"link-2": {
						linkRef: makeLinkRef("link-2", [
							{ role: SOURCE_ROLE, docRef: "src-1" },
							{ role: TARGET_ROLE, docRef: "tgt-2" }
						])
					}
				},
				linkIdsByDocId: { "src-1": ["link-1", "link-2"] }
			},
			changelogIndex: 0
		};

		expect(documents(ACTIVITY_ID, "src-1")(stateWith(documentGraph))).toEqual([{ name: "1" }, { name: "2" }]);
	});

	test("never returns the anchor document, even though it is an entity on every matching link", () => {
		const documentGraph: DocumentGraph = {
			documents: {
				byDocRef: {
					"src-1": loadedDocument("src-1", { name: "anchor" }),
					"tgt-1": loadedDocument("tgt-1", { name: "target" }),
					"other-1": loadedDocument("other-1", { name: "unrelated" })
				}
			},
			links: {
				byId: {
					"link-1": {
						linkRef: makeLinkRef("link-1", [
							{ role: SOURCE_ROLE, docRef: "src-1" },
							{ role: TARGET_ROLE, docRef: "tgt-1" }
						])
					},
					"link-2": {
						linkRef: makeLinkRef("link-2", [
							{ role: SOURCE_ROLE, docRef: "other-1" },
							{ role: TARGET_ROLE, docRef: "tgt-1" }
						])
					}
				},
				linkIdsByDocId: { "src-1": ["link-1"], "other-1": ["link-2"] }
			},
			changelogIndex: 0
		};

		expect(documents(ACTIVITY_ID, "src-1")(stateWith(documentGraph))).toEqual([{ name: "target" }]);
	});

	test("dedupes a target reachable via two matching links to a single result", () => {
		const documentGraph: DocumentGraph = {
			documents: { byDocRef: { "tgt-1": loadedDocument("tgt-1", { name: "target" }) } },
			links: {
				byId: {
					"link-1": {
						linkRef: makeLinkRef("link-1", [
							{ role: SOURCE_ROLE, docRef: "src-1" },
							{ role: TARGET_ROLE, docRef: "tgt-1" }
						])
					},
					"link-2": {
						linkRef: makeLinkRef("link-2", [
							{ role: SOURCE_ROLE, docRef: "src-1" },
							{ role: TARGET_ROLE, docRef: "tgt-1" }
						])
					}
				},
				linkIdsByDocId: { "src-1": ["link-1", "link-2"] }
			},
			changelogIndex: 0
		};

		expect(documents(ACTIVITY_ID, "src-1")(stateWith(documentGraph))).toEqual([{ name: "target" }]);
	});

	test("drops a target docRef with no loaded document instead of yielding undefined", () => {
		const documentGraph: DocumentGraph = {
			documents: { byDocRef: { "tgt-1": { docRef: "tgt-1", loadingState: "loading" } } },
			links: {
				byId: {
					"link-1": {
						linkRef: makeLinkRef("link-1", [
							{ role: SOURCE_ROLE, docRef: "src-1" },
							{ role: TARGET_ROLE, docRef: "tgt-1" }
						])
					}
				},
				linkIdsByDocId: { "src-1": ["link-1"] }
			},
			changelogIndex: 0
		};

		expect(documents(ACTIVITY_ID, "src-1")(stateWith(documentGraph))).toEqual([]);
	});
});
