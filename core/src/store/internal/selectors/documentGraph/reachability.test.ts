// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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
