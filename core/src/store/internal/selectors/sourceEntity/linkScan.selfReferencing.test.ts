// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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

function documentGraphWith(
	links: Record<string, DocumentGraph.Link>,
	linkIdsByDocId: { [docId: string]: string[] } = {}
): DocumentGraph {
	return { documents: { byDocRef: {} }, links: { byId: links, linkIdsByDocId }, changelogIndex: 0 };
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
		const documentGraph = documentGraphWith(
			{
				"link-1": linkFixture("link-1", [
					{ role: PARENT_ROLE, docRef: "unrelated-parent" },
					{ role: CHILD_ROLE, docRef: "unrelated-child" }
				]),
				"reach-1": reachabilityLink("reach-1", ROOT_DOC_REF, "unrelated-child")
			},
			{ [ROOT_DOC_REF]: ["reach-1"] }
		);

		const result = findDocRefFromLinks(documentGraph, RELATIONSHIP_MODEL, CHILD_ROLE, ROOT_DOC_REF);

		expect(result).toBe("unrelated-child");
	});

	test("self-involving link is skipped even when a legitimate later link matches", () => {
		const documentGraph = documentGraphWith(
			{
				"link-self": linkFixture("link-self", [
					{ role: PARENT_ROLE, docRef: ROOT_DOC_REF },
					{ role: CHILD_ROLE, docRef: "phantom-child" }
				]),
				"link-genuine": linkFixture("link-genuine", [
					{ role: PARENT_ROLE, docRef: "unrelated-parent" },
					{ role: CHILD_ROLE, docRef: "unrelated-child" }
				]),
				"reach-1": reachabilityLink("reach-1", ROOT_DOC_REF, "unrelated-child")
			},
			{ [ROOT_DOC_REF]: ["reach-1"] }
		);

		const result = findDocRefFromLinks(documentGraph, RELATIONSHIP_MODEL, CHILD_ROLE, ROOT_DOC_REF);

		expect(result).toBe("unrelated-child");
	});

	test("unreachable match is not returned: an unrelated, already-persisted link elsewhere in the graph is not mistaken for the subject's own source entity", () => {
		const documentGraph = documentGraphWith({
			"link-unrelated": linkFixture("link-unrelated", [
				{ role: PARENT_ROLE, docRef: "unrelated-parent" },
				{ role: CHILD_ROLE, docRef: "unrelated-child" }
			])
		});

		const result = findDocRefFromLinks(documentGraph, RELATIONSHIP_MODEL, CHILD_ROLE, ROOT_DOC_REF);

		expect(result).toBeUndefined();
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
