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

import { isReachableFromRoot } from "./reachability.js";

interface EntityRef {
	readonly role: string;
	readonly docRef: string;
}

function linkFixture(id: string, entities: EntityRef[]): DocumentGraph.Link {
	return {
		linkRef: {
			id,
			linkDescriptor: { relationshipModel: "Rel", entities }
		}
	};
}

function documentGraphWith(links: Record<string, DocumentGraph.Link>): DocumentGraph {
	const linkIdsByDocId: { [docId: string]: string[] } = {};

	for (const link of Object.values(links)) {
		for (const entity of link.linkRef.linkDescriptor.entities) {
			if (!entity.docRef) {
				continue;
			}

			const existing = linkIdsByDocId[entity.docRef] ?? [];

			linkIdsByDocId[entity.docRef] = [...existing, link.linkRef.id];
		}
	}

	return { documents: { byDocRef: {} }, links: { byId: links, linkIdsByDocId }, changelogIndex: 0 };
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.documentGraph.reachability", () => {
	describe("isReachableFromRoot", () => {
		test("returns true when targetDocRef equals rootDocRef", () => {
			const documentGraph = documentGraphWith({});

			const result = isReachableFromRoot(documentGraph, "doc-root", "doc-root");

			expect(result).toBe(true);
		});

		test("returns true when targetDocRef is directly linked from root", () => {
			const documentGraph = documentGraphWith({
				"link-1": linkFixture("link-1", [
					{ role: "rootRole", docRef: "doc-root" },
					{ role: "childRole", docRef: "doc-target" }
				])
			});

			const result = isReachableFromRoot(documentGraph, "doc-root", "doc-target");

			expect(result).toBe(true);
		});

		test("returns true when targetDocRef is reachable via a 2-hop chain", () => {
			const documentGraph = documentGraphWith({
				"link-1": linkFixture("link-1", [
					{ role: "rootRole", docRef: "doc-root" },
					{ role: "midRole", docRef: "doc-mid" }
				]),
				"link-2": linkFixture("link-2", [
					{ role: "midRole", docRef: "doc-mid" },
					{ role: "childRole", docRef: "doc-target" }
				])
			});

			const result = isReachableFromRoot(documentGraph, "doc-root", "doc-target");

			expect(result).toBe(true);
		});

		test("returns false when targetDocRef is not connected to root", () => {
			const documentGraph = documentGraphWith({
				"link-1": linkFixture("link-1", [
					{ role: "aRole", docRef: "doc-a" },
					{ role: "bRole", docRef: "doc-b" }
				])
			});

			const result = isReachableFromRoot(documentGraph, "doc-root", "doc-target");

			expect(result).toBe(false);
		});

		test("terminates instead of looping infinitely when links form a cycle", () => {
			const documentGraph = documentGraphWith({
				"link-1": linkFixture("link-1", [
					{ role: "rootRole", docRef: "doc-root" },
					{ role: "midRole", docRef: "doc-mid" }
				]),
				"link-2": linkFixture("link-2", [
					{ role: "midRole", docRef: "doc-mid" },
					{ role: "rootRole", docRef: "doc-root" }
				])
			});

			const result = isReachableFromRoot(documentGraph, "doc-root", "doc-target");

			expect(result).toBe(false);
		});
	});
});
