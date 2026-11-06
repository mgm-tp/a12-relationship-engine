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

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { DocumentGraph } from "../../state.js";

import { links } from "./links.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "TestRel";
const SOURCE_ROLE = "source";
const TARGET_ROLE = "target";

function makeLinkRef(
	id: string,
	relationshipModel: string,
	entities: readonly { role: string; docRef: string }[]
): Relationship.LinkRef {
	return { id, linkDescriptor: { relationshipModel, entities: [...entities] } };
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

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.link.links", () => {
	test("returns empty array when the document graph is absent", () => {
		expect(links(ACTIVITY_ID)(stateWith())).toEqual([]);
	});

	test("returns every link in byId order when no filters are given", () => {
		const documentGraph: DocumentGraph = {
			documents: { byDocRef: {} },
			links: {
				byId: {
					"link-1": {
						linkRef: makeLinkRef("link-1", RELATIONSHIP_MODEL, [
							{ role: SOURCE_ROLE, docRef: "src-1" },
							{ role: TARGET_ROLE, docRef: "tgt-1" }
						])
					},
					"link-2": {
						linkRef: makeLinkRef("link-2", RELATIONSHIP_MODEL, [
							{ role: SOURCE_ROLE, docRef: "src-2" },
							{ role: TARGET_ROLE, docRef: "tgt-2" }
						])
					}
				},
				linkIdsByDocId: {}
			},
			changelogIndex: 0
		};
		const result = links(ACTIVITY_ID)(stateWith(documentGraph));

		expect(result.map(([linkRef]) => linkRef?.id)).toEqual(["link-1", "link-2"]);
	});

	test("resolves linkDocument from documents.byDocRef when linkDocRef is set, undefined when it is not", () => {
		const documentGraph: DocumentGraph = {
			documents: {
				byDocRef: {
					"link-doc-1": {
						docRef: "link-doc-1",
						document: { foo: "bar" },
						documentModelName: "M",
						loadingState: "loaded"
					}
				}
			},
			links: {
				byId: {
					"link-1": {
						linkRef: makeLinkRef("link-1", RELATIONSHIP_MODEL, [
							{ role: SOURCE_ROLE, docRef: "src-1" },
							{ role: TARGET_ROLE, docRef: "tgt-1" }
						]),
						linkDocRef: "link-doc-1"
					},
					"link-2": {
						linkRef: makeLinkRef("link-2", RELATIONSHIP_MODEL, [
							{ role: SOURCE_ROLE, docRef: "src-2" },
							{ role: TARGET_ROLE, docRef: "tgt-2" }
						])
					}
				},
				linkIdsByDocId: {}
			},
			changelogIndex: 0
		};
		const result = links(ACTIVITY_ID)(stateWith(documentGraph));

		expect(result.find(([linkRef]) => linkRef?.id === "link-1")?.[1]).toEqual({ foo: "bar" });
		expect(result.find(([linkRef]) => linkRef?.id === "link-2")?.[1]).toBeUndefined();
	});

	test("memoization identity: the same state object twice returns the same array reference", () => {
		const documentGraph: DocumentGraph = {
			documents: { byDocRef: {} },
			links: {
				byId: {
					"link-1": {
						linkRef: makeLinkRef("link-1", RELATIONSHIP_MODEL, [
							{ role: SOURCE_ROLE, docRef: "src-1" },
							{ role: TARGET_ROLE, docRef: "tgt-1" }
						])
					}
				},
				linkIdsByDocId: {}
			},
			changelogIndex: 0
		};
		const state = stateWith(documentGraph);

		expect(links(ACTIVITY_ID)(state)).toBe(links(ACTIVITY_ID)(state));
	});

	test("a changelog-free state still returns the full result set (Document-Graph-only boundary)", () => {
		const documentGraph: DocumentGraph = {
			documents: { byDocRef: {} },
			links: {
				byId: {
					"link-1": {
						linkRef: makeLinkRef("link-1", RELATIONSHIP_MODEL, [
							{ role: SOURCE_ROLE, docRef: "src-1" },
							{ role: TARGET_ROLE, docRef: "tgt-1" }
						])
					}
				},
				linkIdsByDocId: {}
			},
			changelogIndex: 0
		};
		const withoutChangelog = links(ACTIVITY_ID)(stateWith(documentGraph, false));
		const withChangelog = links(ACTIVITY_ID)(stateWith(documentGraph, true));

		expect(withoutChangelog.map(([linkRef]) => linkRef?.id)).toEqual(["link-1"]);
		expect(withChangelog.map(([linkRef]) => linkRef?.id)).toEqual(["link-1"]);
	});
});
