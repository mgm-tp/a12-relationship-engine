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
import type { LoadedDocument } from "../documentGraph/utils.js";

import { findDocRefByGroupRef } from "./groupRefLookup.js";

function loadedDocument(docRef: string, document: LoadedDocument["document"] = {}): DocumentGraph.Document {
	return { docRef, document, documentModelName: "TestDocumentModel", loadingState: "loaded" };
}

function missingDocument(docRef: string): DocumentGraph.Document {
	return { docRef, loadingState: "missing" };
}

function documentGraphWith(documents: DocumentGraph.Document[]): DocumentGraph {
	const byDocRef: Record<string, DocumentGraph.Document> = {};

	for (const document of documents) {
		byDocRef[document.docRef] = document;
	}

	return { documents: { byDocRef }, links: { byId: {}, linkIdsByDocId: {} }, changelogIndex: 0 };
}

function linkBetween(fromDocRef: string, toDocRef: string): DocumentGraph.Link {
	return {
		linkRef: {
			id: `${fromDocRef}->${toDocRef}`,
			linkDescriptor: {
				relationshipModel: "Rel",
				entities: [
					{ role: "fromRole", docRef: fromDocRef },
					{ role: "toRole", docRef: toDocRef }
				]
			}
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.sourceEntity.groupRefLookup", () => {
	describe("findDocRefByGroupRef", () => {
		test("returns the docRef when it contains the groupRef string", () => {
			const documentGraph = documentGraphWith([loadedDocument("cddDocument/1/PostAddress-groupA")]);

			const result = findDocRefByGroupRef(documentGraph, "groupA");

			expect(result).toBe("cddDocument/1/PostAddress-groupA");
		});

		test("returns the docRef when document metadata has a matching groupRef", () => {
			const documentGraph = documentGraphWith([loadedDocument("cddDocument/1", { __meta: { groupRef: "groupB" } })]);

			const result = findDocRefByGroupRef(documentGraph, "groupB");

			expect(result).toBe("cddDocument/1");
		});

		test("returns the preferred docRef when it is among the matches", () => {
			const documentGraph = documentGraphWith([
				loadedDocument("cddDocument/1-groupC"),
				loadedDocument("cddDocument/2-groupC")
			]);

			const result = findDocRefByGroupRef(documentGraph, "groupC", "cddDocument/2-groupC");

			expect(result).toBe("cddDocument/2-groupC");
		});

		test("returns undefined when no documents match the groupRef", () => {
			const documentGraph = documentGraphWith([
				loadedDocument("cddDocument/1"),
				missingDocument("cddDocument/2-groupD")
			]);

			const result = findDocRefByGroupRef(documentGraph, "groupD");

			expect(result).toBeUndefined();
		});

		test("returns the preferred docRef among 3+ sibling candidates", () => {
			const documentGraph = documentGraphWith([
				loadedDocument("cddDocument/1-groupE"),
				loadedDocument("cddDocument/2-groupE"),
				loadedDocument("cddDocument/3-groupE")
			]);

			const result = findDocRefByGroupRef(documentGraph, "groupE", "cddDocument/2-groupE");

			expect(result).toBe("cddDocument/2-groupE");
		});

		test("narrows 3+ sibling candidates to the single one reachable from ancestorDocRef", () => {
			const documentGraph: DocumentGraph = {
				documents: {
					byDocRef: {
						root: loadedDocument("root"),
						"cddDocument/1-groupF": loadedDocument("cddDocument/1-groupF"),
						"cddDocument/2-groupF": loadedDocument("cddDocument/2-groupF"),
						"cddDocument/3-groupF": loadedDocument("cddDocument/3-groupF")
					}
				},
				links: {
					byId: { link1: linkBetween("root", "cddDocument/2-groupF") },
					linkIdsByDocId: { root: ["link1"] }
				},
				changelogIndex: 0
			};

			const result = findDocRefByGroupRef(documentGraph, "groupF", undefined, "root");

			expect(result).toBe("cddDocument/2-groupF");
		});

		test("returns undefined when ancestorDocRef narrowing still leaves 2+ candidates", () => {
			const documentGraph: DocumentGraph = {
				documents: {
					byDocRef: {
						root: loadedDocument("root"),
						"cddDocument/1-groupG": loadedDocument("cddDocument/1-groupG"),
						"cddDocument/2-groupG": loadedDocument("cddDocument/2-groupG"),
						"cddDocument/3-groupG": loadedDocument("cddDocument/3-groupG")
					}
				},
				links: {
					byId: {
						link1: linkBetween("root", "cddDocument/1-groupG"),
						link2: linkBetween("root", "cddDocument/2-groupG")
					},
					linkIdsByDocId: { root: ["link1", "link2"] }
				},
				changelogIndex: 0
			};

			const result = findDocRefByGroupRef(documentGraph, "groupG", undefined, "root");

			expect(result).toBeUndefined();
		});

		test("returns undefined for 3+ candidates with no preferred and no ancestorDocRef (no more matches[0])", () => {
			const documentGraph = documentGraphWith([
				loadedDocument("cddDocument/1-groupH"),
				loadedDocument("cddDocument/2-groupH"),
				loadedDocument("cddDocument/3-groupH")
			]);

			const result = findDocRefByGroupRef(documentGraph, "groupH");

			expect(result).toBeUndefined();
		});
	});
});
