// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { DocumentGraph } from "../../state.js";

import { findDocRefFromLinks } from "./linkScan.js";

interface EntityRef {
	readonly role: string;
	readonly docRef: string;
}

function linkFixture(id: string, relationshipModel: string, entities: EntityRef[]): DocumentGraph.Link {
	return { linkRef: { id, linkDescriptor: { relationshipModel, entities } } };
}

function documentGraphWith(
	documents: DocumentGraph.Document[],
	links: Record<string, DocumentGraph.Link> = {},
	linkIdsByDocId: { [docId: string]: string[] } = {}
): DocumentGraph {
	const byDocRef: Record<string, DocumentGraph.Document> = {};

	for (const document of documents) {
		byDocRef[document.docRef] = document;
	}

	return { documents: { byDocRef }, links: { byId: links, linkIdsByDocId }, changelogIndex: 0 };
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.sourceEntity.linkScan", () => {
	describe("findDocRefFromLinks", () => {
		test("returns the entity docRef when a single link matches", () => {
			const documentGraph = documentGraphWith([], {
				"link-1": linkFixture("link-1", "Rel", [
					{ role: "sourceRole", docRef: "doc-a" },
					{ role: "targetRole", docRef: "doc-b" }
				])
			});

			const result = findDocRefFromLinks(documentGraph, "Rel", "sourceRole");

			expect(result).toBe("doc-a");
		});

		test("returns the reachable link when multiple links match", () => {
			const documentGraph = documentGraphWith(
				[],
				{
					"link-1": linkFixture("link-1", "Rel", [
						{ role: "sourceRole", docRef: "doc-a" },
						{ role: "targetRole", docRef: "doc-x" }
					]),
					"link-2": linkFixture("link-2", "Rel", [
						{ role: "sourceRole", docRef: "doc-b" },
						{ role: "targetRole", docRef: "doc-y" }
					]),
					"link-root": linkFixture("link-root", "Root", [
						{ role: "rootRole", docRef: "doc-root" },
						{ role: "childRole", docRef: "doc-b" }
					])
				},
				{ "doc-root": ["link-root"], "doc-b": ["link-root"] }
			);

			const result = findDocRefFromLinks(documentGraph, "Rel", "sourceRole", "doc-root");

			expect(result).toBe("doc-b");
		});

		test("returns the first match when no rootDocRef is provided", () => {
			const documentGraph = documentGraphWith([], {
				"link-1": linkFixture("link-1", "Rel", [
					{ role: "sourceRole", docRef: "doc-a" },
					{ role: "targetRole", docRef: "doc-b" }
				]),
				"link-2": linkFixture("link-2", "Rel", [
					{ role: "sourceRole", docRef: "doc-c" },
					{ role: "targetRole", docRef: "doc-d" }
				])
			});

			const result = findDocRefFromLinks(documentGraph, "Rel", "sourceRole");

			expect(result).toBe("doc-a");
		});

		test("returns undefined when no links match", () => {
			const documentGraph = documentGraphWith([], {
				"link-1": linkFixture("link-1", "OtherRel", [
					{ role: "sourceRole", docRef: "doc-a" },
					{ role: "targetRole", docRef: "doc-b" }
				])
			});

			const result = findDocRefFromLinks(documentGraph, "Rel", "sourceRole");

			expect(result).toBeUndefined();
		});
	});
});
