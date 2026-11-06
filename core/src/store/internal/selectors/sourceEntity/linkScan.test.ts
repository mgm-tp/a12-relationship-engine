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
