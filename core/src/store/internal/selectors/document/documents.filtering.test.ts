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

// Covers: DocumentSelectors.documents — relationshipName/targetRole filtering

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { DocumentGraph } from "../../state.js";
import type { LoadedDocument } from "../documentGraph/utils.js";

import { documents } from "./documents.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "TestRel";
const OTHER_RELATIONSHIP_MODEL = "OtherRel";
const SOURCE_ROLE = "source";
const TARGET_ROLE = "target";
const OTHER_ROLE = "other";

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

function stateWith(documentGraph?: DocumentGraph, includeChangelog = false): object {
	const dataHolders: object[] = [];

	if (documentGraph) {
		dataHolders.push({ descriptor: { type: "document_graph", feature: "relationship" }, data: documentGraph });
	}

	if (includeChangelog) {
		dataHolders.push({
			descriptor: { type: "changelog", feature: "relationship" },
			data: { changes: [], checkpoints: [] }
		});
	}

	return { activities: { [ACTIVITY_ID]: { id: ACTIVITY_ID, dataHolders } } };
}

function twoNeighbourGraph(): DocumentGraph {
	return {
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
					linkRef: makeLinkRef(
						"link-2",
						[
							{ role: SOURCE_ROLE, docRef: "src-1" },
							{ role: OTHER_ROLE, docRef: "tgt-2" }
						],
						OTHER_RELATIONSHIP_MODEL
					)
				}
			},
			linkIdsByDocId: { "src-1": ["link-1", "link-2"] }
		},
		changelogIndex: 0
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.document.documents filtering", () => {
	test("relationshipName alone excludes a neighbour reached only through another relationship", () => {
		const result = documents(ACTIVITY_ID, "src-1", RELATIONSHIP_MODEL)(stateWith(twoNeighbourGraph()));

		expect(result).toEqual([{ name: "1" }]);
	});

	test("targetRole alone excludes an entity whose role differs", () => {
		const result = documents(ACTIVITY_ID, "src-1", undefined, TARGET_ROLE)(stateWith(twoNeighbourGraph()));

		expect(result).toEqual([{ name: "1" }]);
	});

	test("both filters together narrow to the single matching neighbour", () => {
		const result = documents(ACTIVITY_ID, "src-1", RELATIONSHIP_MODEL, TARGET_ROLE)(stateWith(twoNeighbourGraph()));

		expect(result).toEqual([{ name: "1" }]);
	});

	test("excludes the anchor even when its own role equals the applied targetRole filter", () => {
		const documentGraph: DocumentGraph = {
			documents: {
				byDocRef: {
					"src-1": loadedDocument("src-1", { name: "anchor" }),
					"tgt-1": loadedDocument("tgt-1", { name: "target" })
				}
			},
			links: {
				byId: {
					"link-1": {
						linkRef: makeLinkRef("link-1", [
							{ role: TARGET_ROLE, docRef: "src-1" },
							{ role: TARGET_ROLE, docRef: "tgt-1" }
						])
					}
				},
				linkIdsByDocId: { "src-1": ["link-1"] }
			},
			changelogIndex: 0
		};
		const result = documents(ACTIVITY_ID, "src-1", undefined, TARGET_ROLE)(stateWith(documentGraph));

		expect(result).toEqual([{ name: "target" }]);
	});

	test("memoization identity: the same state object twice returns the same array reference", () => {
		const documentGraph: DocumentGraph = {
			documents: { byDocRef: { "tgt-1": loadedDocument("tgt-1", { name: "target" }) } },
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
		const state = stateWith(documentGraph);

		expect(documents(ACTIVITY_ID, "src-1")(state)).toBe(documents(ACTIVITY_ID, "src-1")(state));
	});

	test("a changelog-free state still returns the full result set (Document-Graph-only boundary)", () => {
		const documentGraph: DocumentGraph = {
			documents: { byDocRef: { "tgt-1": loadedDocument("tgt-1", { name: "target" }) } },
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

		expect(documents(ACTIVITY_ID, "src-1")(stateWith(documentGraph, false))).toEqual([{ name: "target" }]);
		expect(documents(ACTIVITY_ID, "src-1")(stateWith(documentGraph, true))).toEqual([{ name: "target" }]);
	});
});
