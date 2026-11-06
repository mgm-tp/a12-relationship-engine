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

const RELATIONSHIP_MODEL = "CategoryCategory";
const CHILD_ROLE = "ChildCategory";
const PARENT_ROLE = "ParentCategory";
const ROOT_DOC_REF = "root-doc";

interface EntityRef {
	readonly role: string;
	readonly docRef: string;
}

function linkFixture(id: string, entities: EntityRef[]): DocumentGraph.Link {
	return { linkRef: { id, linkDescriptor: { relationshipModel: RELATIONSHIP_MODEL, entities } } };
}

function documentGraphWith(links: Record<string, DocumentGraph.Link>): DocumentGraph {
	return { documents: { byDocRef: {} }, links: { byId: links, linkIdsByDocId: {} }, changelogIndex: 0 };
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.sourceEntity.linkScan.selfReferencing", () => {
	test("skips a link where the subject plays the other role", () => {
		const documentGraph = documentGraphWith({
			"link-1": linkFixture("link-1", [
				{ role: PARENT_ROLE, docRef: ROOT_DOC_REF },
				{ role: CHILD_ROLE, docRef: "other-doc" }
			])
		});

		const result = findDocRefFromLinks(documentGraph, RELATIONSHIP_MODEL, CHILD_ROLE, ROOT_DOC_REF);

		expect(result).toBeUndefined();
	});

	test("keeps a link whose sourceRole entity is the subject itself", () => {
		const documentGraph = documentGraphWith({
			"link-1": linkFixture("link-1", [
				{ role: PARENT_ROLE, docRef: "other-doc" },
				{ role: CHILD_ROLE, docRef: ROOT_DOC_REF }
			])
		});

		const result = findDocRefFromLinks(documentGraph, RELATIONSHIP_MODEL, CHILD_ROLE, ROOT_DOC_REF);

		expect(result).toBe(ROOT_DOC_REF);
	});

	test("does not skip when no rootDocRef is given", () => {
		const documentGraph = documentGraphWith({
			"link-1": linkFixture("link-1", [
				{ role: PARENT_ROLE, docRef: ROOT_DOC_REF },
				{ role: CHILD_ROLE, docRef: "other-doc" }
			])
		});

		const result = findDocRefFromLinks(documentGraph, RELATIONSHIP_MODEL, CHILD_ROLE);

		expect(result).toBe("other-doc");
	});

	test("genuine cross-document match: rootDocRef absent from the link's entities resolves normally", () => {
		const documentGraph = documentGraphWith({
			"link-1": linkFixture("link-1", [
				{ role: PARENT_ROLE, docRef: "unrelated-parent" },
				{ role: CHILD_ROLE, docRef: "unrelated-child" }
			])
		});

		const result = findDocRefFromLinks(documentGraph, RELATIONSHIP_MODEL, CHILD_ROLE, ROOT_DOC_REF);

		expect(result).toBe("unrelated-child");
	});

	test("self-involving link is skipped even when a legitimate later link matches", () => {
		const documentGraph = documentGraphWith({
			"link-self": linkFixture("link-self", [
				{ role: PARENT_ROLE, docRef: ROOT_DOC_REF },
				{ role: CHILD_ROLE, docRef: "phantom-child" }
			]),
			"link-genuine": linkFixture("link-genuine", [
				{ role: PARENT_ROLE, docRef: "unrelated-parent" },
				{ role: CHILD_ROLE, docRef: "unrelated-child" }
			])
		});

		const result = findDocRefFromLinks(documentGraph, RELATIONSHIP_MODEL, CHILD_ROLE, ROOT_DOC_REF);

		expect(result).toBe("unrelated-child");
	});

	test("resolves a genuine self-link where the subject is its own parent and child", () => {
		const documentGraph = documentGraphWith({
			"link-self": linkFixture("link-self", [
				{ role: PARENT_ROLE, docRef: ROOT_DOC_REF },
				{ role: CHILD_ROLE, docRef: ROOT_DOC_REF }
			])
		});

		const result = findDocRefFromLinks(documentGraph, RELATIONSHIP_MODEL, CHILD_ROLE, ROOT_DOC_REF);

		expect(result).toBe(ROOT_DOC_REF);
	});

	test("only exempts the matched entity when two entities share sourceRole", () => {
		const documentGraph = documentGraphWith({
			"link-1": linkFixture("link-1", [
				{ role: CHILD_ROLE, docRef: "other-doc" },
				{ role: CHILD_ROLE, docRef: ROOT_DOC_REF }
			])
		});

		const result = findDocRefFromLinks(documentGraph, RELATIONSHIP_MODEL, CHILD_ROLE, ROOT_DOC_REF);

		expect(result).toBeUndefined();
	});
});
