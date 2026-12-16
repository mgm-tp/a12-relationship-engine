// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { matches } from "./base.js";
import type { FindLinkParams } from "./types.js";

const RELATIONSHIP_MODEL = "CategoryCategory";

const SELF_REFERENTIAL_DESCRIPTOR: Relationship.LinkDescriptor = {
	relationshipModel: RELATIONSHIP_MODEL,
	entities: [
		{ role: "ParentCategory", docRef: "cat-1" },
		{ role: "ChildCategory", docRef: "cat-2" }
	]
};

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.link.base.matches", () => {
	test("matches a normal 2-entity link when source and target are on different entities", () => {
		const params: FindLinkParams = {
			relationshipName: RELATIONSHIP_MODEL,
			source: { role: "ParentCategory", docRef: "cat-1" },
			target: { role: "ChildCategory", docRef: "cat-2" }
		};

		expect(matches(SELF_REFERENTIAL_DESCRIPTOR, params)).toBe(true);
	});

	test("rejects a query whose source and target both resolve to the same entity", () => {
		// Duplicate-participant case: exactly one entity satisfies (docRef=cat-1, role=ParentCategory) —
		// nothing else can satisfy the identical target criterion as a distinct entity.
		const duplicateParams: FindLinkParams = {
			relationshipName: RELATIONSHIP_MODEL,
			source: { role: "ParentCategory", docRef: "cat-1" },
			target: { role: "ParentCategory", docRef: "cat-1" }
		};

		expect(matches(SELF_REFERENTIAL_DESCRIPTOR, duplicateParams)).toBe(false);
	});

	test("returns false when no entity satisfies the source criterion", () => {
		const params: FindLinkParams = {
			relationshipName: RELATIONSHIP_MODEL,
			source: { role: "ParentCategory", docRef: "missing" },
			target: { role: "ChildCategory", docRef: "cat-2" }
		};

		expect(matches(SELF_REFERENTIAL_DESCRIPTOR, params)).toBe(false);
	});

	test("returns false when no entity satisfies the target criterion", () => {
		const params: FindLinkParams = {
			relationshipName: RELATIONSHIP_MODEL,
			source: { role: "ParentCategory", docRef: "cat-1" },
			target: { role: "ChildCategory", docRef: "missing" }
		};

		expect(matches(SELF_REFERENTIAL_DESCRIPTOR, params)).toBe(false);
	});
});
