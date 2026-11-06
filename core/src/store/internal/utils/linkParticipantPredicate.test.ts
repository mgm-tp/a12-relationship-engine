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

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { findDistinctTargetEntity, matchesDistinctParticipants } from "./linkParticipantPredicate.js";

type Entity = Relationship.LinkEntitySpec;

const NORMAL_LINK: readonly Entity[] = [
	{ role: "source", docRef: "src-1" },
	{ role: "target", docRef: "tgt-1" }
];

// Mirrors CategoryCategory.json's genuinely self-referential shape: both roles share a document
// model, so the query's own sourceDocRef can coincide with the role the target check is looking for.
const SELF_REFERENTIAL_LINK: readonly Entity[] = [
	{ role: "ParentCategory", docRef: "cat-1" },
	{ role: "ChildCategory", docRef: "cat-2" }
];

// Degenerate self-link: the same docRef holds both roles. Two entities satisfy the source
// docRef criterion, so a greedy first-match binding would wrongly exclude the valid pair.
const SAME_DOC_REF_SELF_LINK: readonly Entity[] = [
	{ role: "ParentCategory", docRef: "cat-1" },
	{ role: "ChildCategory", docRef: "cat-1" }
];

// >2 entities: only the FIRST source-matching entity (index 0) also satisfies the target
// criterion. A valid distinct pair exists at source=idx1/target=idx0, but a greedy binding that
// commits to the first source match (idx0) would search among the remaining entities and miss it.
const THREE_ENTITY_LINK: readonly Entity[] = [
	{ role: "Parent", docRef: "A" },
	{ role: "Child", docRef: "A" },
	{ role: "Child", docRef: "B" }
];

describe("com.mgmtp.a12.relationshipengine-core.store.utils.linkParticipantPredicate", () => {
	describe("matchesDistinctParticipants", () => {
		test("normal 2-entity link: source and target criteria on different entities match", () => {
			expect(
				matchesDistinctParticipants(
					NORMAL_LINK,
					(e) => e.docRef === "src-1",
					(e) => e.role === "target"
				)
			).toBe(true);
		});

		test("self-referential shape: distinct entities for source and target still match", () => {
			expect(
				matchesDistinctParticipants(
					SELF_REFERENTIAL_LINK,
					(e) => e.docRef === "cat-1",
					(e) => e.role === "ChildCategory"
				)
			).toBe(true);
		});

		test("rejects when only entity satisfying both source and target criteria is the same entity", () => {
			// cat-1 is the only entity satisfying the source docRef; it is also the only entity with role
			// ParentCategory, so no distinct entity can satisfy the target — this is defect 5's actual bug.
			expect(
				matchesDistinctParticipants(
					SELF_REFERENTIAL_LINK,
					(e) => e.docRef === "cat-1",
					(e) => e.role === "ParentCategory"
				)
			).toBe(false);
		});

		test("sourceDocRef criterion present, target criterion absent: only source is checked", () => {
			expect(matchesDistinctParticipants(SELF_REFERENTIAL_LINK, (e) => e.docRef === "cat-1", undefined)).toBe(true);
			expect(matchesDistinctParticipants(SELF_REFERENTIAL_LINK, (e) => e.docRef === "missing", undefined)).toBe(false);
		});

		test("target criterion present, sourceDocRef absent: only target is checked", () => {
			expect(matchesDistinctParticipants(SELF_REFERENTIAL_LINK, undefined, (e) => e.role === "ChildCategory")).toBe(
				true
			);
			expect(matchesDistinctParticipants(SELF_REFERENTIAL_LINK, undefined, (e) => e.role === "missing")).toBe(false);
		});

		test("both criteria absent: trivially satisfied", () => {
			expect(matchesDistinctParticipants(SELF_REFERENTIAL_LINK, undefined, undefined)).toBe(true);
		});
	});

	describe("findDistinctTargetEntity", () => {
		test("returns the entity satisfying target that is distinct from the source-matching entity", () => {
			const result = findDistinctTargetEntity(
				SELF_REFERENTIAL_LINK,
				(e) => e.docRef === "cat-1",
				() => true
			);

			expect(result).toEqual({ role: "ChildCategory", docRef: "cat-2" });
		});

		test("returns undefined when the only target-matching entity is the source-matching entity itself", () => {
			const result = findDistinctTargetEntity(
				SELF_REFERENTIAL_LINK,
				(e) => e.docRef === "cat-1",
				(e) => e.role === "ParentCategory"
			);

			expect(result).toBeUndefined();
		});

		test("no source criterion: returns the first entity satisfying target without exclusion", () => {
			const result = findDistinctTargetEntity(SELF_REFERENTIAL_LINK, undefined, (e) => e.role === "ParentCategory");

			expect(result).toEqual({ role: "ParentCategory", docRef: "cat-1" });
		});

		test("no entity satisfies the source criterion: returns undefined", () => {
			const result = findDistinctTargetEntity(
				SELF_REFERENTIAL_LINK,
				(e) => e.docRef === "missing",
				() => true
			);

			expect(result).toBeUndefined();
		});

		test("same-docRef self-link: finds the distinct pair even though the first source match doesn't hold the target role", () => {
			const result = findDistinctTargetEntity(
				SAME_DOC_REF_SELF_LINK,
				(e) => e.docRef === "cat-1",
				(e) => e.role === "ParentCategory"
			);

			expect(result).toEqual({ role: "ParentCategory", docRef: "cat-1" });
		});

		test(">2 entities: finds the distinct pair when only a later source match pairs with an earlier target match", () => {
			const result = findDistinctTargetEntity(
				THREE_ENTITY_LINK,
				(e) => e.docRef === "A",
				(e) => e.role === "Parent"
			);

			expect(result).toEqual({ role: "Parent", docRef: "A" });
		});
	});
});
