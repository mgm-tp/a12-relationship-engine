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

import type { DocumentGraph } from "../../state.js";

import { findDocRefFromLinks } from "./linkScan.js";

const ROOT_DOC_REF = "doc-root";
const RELATIONSHIP = "Rel";
const SOURCE_ROLE = "sourceRole";
const ANCHOR_GROUP_REF = "AnchorGroup";

function relLink(id: string, sourceDocRef: string, targetDocRef: string): DocumentGraph.Link {
	return {
		linkRef: {
			id,
			linkDescriptor: {
				relationshipModel: RELATIONSHIP,
				entities: [
					{ role: SOURCE_ROLE, docRef: sourceDocRef },
					{ role: "targetRole", docRef: targetDocRef }
				]
			}
		}
	};
}

function reachabilityLink(id: string, from: string, to: string): DocumentGraph.Link {
	return {
		linkRef: {
			id,
			linkDescriptor: {
				relationshipModel: "Reachability",
				entities: [
					{ role: "parent", docRef: from },
					{ role: "child", docRef: to }
				]
			}
		}
	};
}

function loadedDocument(docRef: string, document: object = {}): DocumentGraph.Document {
	return { docRef, document, documentModelName: "TestDocumentModel", loadingState: "loaded" };
}

function bothReachableDocumentGraph(): DocumentGraph {
	return {
		documents: {
			byDocRef: {
				"doc-a": loadedDocument("doc-a"),
				"doc-b": loadedDocument("doc-b", { __meta: { groupRef: ANCHOR_GROUP_REF } })
			}
		},
		links: {
			byId: {
				"rel-a": relLink("rel-a", "doc-a", "doc-a-target"),
				"rel-b": relLink("rel-b", "doc-b", "doc-b-target"),
				"reach-a": reachabilityLink("reach-a", ROOT_DOC_REF, "doc-a"),
				"reach-b": reachabilityLink("reach-b", ROOT_DOC_REF, "doc-b")
			},
			linkIdsByDocId: { [ROOT_DOC_REF]: ["reach-a", "reach-b"] }
		},
		changelogIndex: 0
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.sourceEntity.linkScan.bothReachable", () => {
	describe("findDocRefFromLinks", () => {
		test("both candidates reachable from root: groupRef anchor disambiguates over iteration order", () => {
			const documentGraph = bothReachableDocumentGraph();

			const result = findDocRefFromLinks(documentGraph, RELATIONSHIP, SOURCE_ROLE, ROOT_DOC_REF, [ANCHOR_GROUP_REF]);

			expect(result).toBe("doc-b");
		});

		test("both candidates reachable from root, anchor doesn't match either: falls back to first reachable", () => {
			const documentGraph = bothReachableDocumentGraph();

			const result = findDocRefFromLinks(documentGraph, RELATIONSHIP, SOURCE_ROLE, ROOT_DOC_REF, ["NoSuchGroup"]);

			expect(result).toBe("doc-a");
		});

		test("unchanged when no ancestorGroupRefs supplied: returns first reachable in iteration order", () => {
			const documentGraph = bothReachableDocumentGraph();

			const result = findDocRefFromLinks(documentGraph, RELATIONSHIP, SOURCE_ROLE, ROOT_DOC_REF);

			expect(result).toBe("doc-a");
		});
	});
});
