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

import type { RelationshipEngineDataHolder } from "../../../../store/index.js";

import { alreadyLinkedDocRefs } from "./alreadyLinkedDocRefs.js";

type DocumentGraph = RelationshipEngineDataHolder.DocumentGraphDataHolder["data"];

const RELATIONSHIP_MODEL = "CategoryCategory";
const PARENT_ROLE = "ParentCategory";
const CHILD_ROLE = "ChildCategory";

interface LinkEntry {
	readonly id: string;
	readonly parentDocRef: string;
	readonly childDocRef: string;
}

// Mirrors CategoryCategory.json: both roles share a document model, so one document can hold either role.
function makeCategoryDocumentGraph(links: readonly LinkEntry[]): DocumentGraph {
	const byId: DocumentGraph["links"]["byId"] = {};

	for (const { id, parentDocRef, childDocRef } of links) {
		byId[id] = {
			linkRef: {
				id,
				linkDescriptor: {
					relationshipModel: RELATIONSHIP_MODEL,
					entities: [
						{ role: PARENT_ROLE, docRef: parentDocRef },
						{ role: CHILD_ROLE, docRef: childDocRef }
					]
				}
			}
		};
	}

	return { documents: { byDocRef: {} }, links: { byId, linkIdsByDocId: {} }, changelogIndex: 0 };
}

describe("com.mgmtp.a12.relationshipengine-core.view.components.dualPane.alreadyLinkedDocRefs.selfReferencing", () => {
	test("a source with a real parent and a real child is excluded from both role panes", () => {
		const documentGraph = makeCategoryDocumentGraph([
			{ id: "link-ahi-mid", parentDocRef: "ahi", childDocRef: "mid" },
			{ id: "link-mid-tacu", parentDocRef: "mid", childDocRef: "tacu" }
		]);

		const childRoleResult = alreadyLinkedDocRefs(documentGraph, RELATIONSHIP_MODEL, CHILD_ROLE, "mid", PARENT_ROLE);
		const parentRoleResult = alreadyLinkedDocRefs(documentGraph, RELATIONSHIP_MODEL, PARENT_ROLE, "mid", CHILD_ROLE);

		expect(childRoleResult).toEqual(new Set(["tacu"]));
		expect(childRoleResult.has("mid")).toBe(false);
		expect(parentRoleResult).toEqual(new Set(["ahi"]));
		expect(parentRoleResult.has("mid")).toBe(false);
	});

	test("no sibling leakage: branchA's already-linked set excludes branchB and mid", () => {
		const documentGraph = makeCategoryDocumentGraph([
			{ id: "link-mid-branchA", parentDocRef: "mid", childDocRef: "branchA" },
			{ id: "link-mid-branchB", parentDocRef: "mid", childDocRef: "branchB" },
			{ id: "link-branchA-child", parentDocRef: "branchA", childDocRef: "branchAChild" },
			{ id: "link-branchB-child", parentDocRef: "branchB", childDocRef: "branchBChild" }
		]);

		const result = alreadyLinkedDocRefs(documentGraph, RELATIONSHIP_MODEL, CHILD_ROLE, "branchA", PARENT_ROLE);

		expect(result).toEqual(new Set(["branchAChild"]));
	});

	test("genuine self-link is preserved: a document linked to itself is not suppressed as a false negative", () => {
		const documentGraph = makeCategoryDocumentGraph([{ id: "link-self", parentDocRef: "cat-2", childDocRef: "cat-2" }]);

		const result = alreadyLinkedDocRefs(documentGraph, RELATIONSHIP_MODEL, CHILD_ROLE, "cat-2", PARENT_ROLE);

		expect(result).toEqual(new Set(["cat-2"]));
	});

	test("reversed link insertion order yields identical sets", () => {
		const forwardOrder = makeCategoryDocumentGraph([
			{ id: "link-ahi-mid", parentDocRef: "ahi", childDocRef: "mid" },
			{ id: "link-mid-tacu", parentDocRef: "mid", childDocRef: "tacu" }
		]);
		const reversedOrder = makeCategoryDocumentGraph([
			{ id: "link-mid-tacu", parentDocRef: "mid", childDocRef: "tacu" },
			{ id: "link-ahi-mid", parentDocRef: "ahi", childDocRef: "mid" }
		]);

		const forwardResult = alreadyLinkedDocRefs(forwardOrder, RELATIONSHIP_MODEL, CHILD_ROLE, "mid", PARENT_ROLE);
		const reversedResult = alreadyLinkedDocRefs(reversedOrder, RELATIONSHIP_MODEL, CHILD_ROLE, "mid", PARENT_ROLE);

		expect(reversedResult).toEqual(forwardResult);
	});

	test("unresolved source: fails safe with an empty set even for a self-referencing relationship", () => {
		const documentGraph = makeCategoryDocumentGraph([{ id: "link-ahi-mid", parentDocRef: "ahi", childDocRef: "mid" }]);

		const result = alreadyLinkedDocRefs(documentGraph, RELATIONSHIP_MODEL, CHILD_ROLE, undefined, PARENT_ROLE);

		expect(result).toEqual(new Set());
	});

	test("sourceRole is enforced: a role that doesn't match the source's actual role in the link excludes it", () => {
		const documentGraph = makeCategoryDocumentGraph([
			{ id: "link-ahi-mid", parentDocRef: "ahi", childDocRef: "mid" },
			{ id: "link-mid-tacu", parentDocRef: "mid", childDocRef: "tacu" }
		]);

		// "mid" is only PARENT_ROLE in link-mid-tacu, so a wrong CHILD_ROLE constraint drops the match
		// that docRef-only matching would otherwise find.
		const wrongRole = alreadyLinkedDocRefs(documentGraph, RELATIONSHIP_MODEL, CHILD_ROLE, "mid", CHILD_ROLE);
		const correctRole = alreadyLinkedDocRefs(documentGraph, RELATIONSHIP_MODEL, CHILD_ROLE, "mid", PARENT_ROLE);

		expect(wrongRole).toEqual(new Set());
		expect(correctRole).toEqual(new Set(["tacu"]));
	});
});
