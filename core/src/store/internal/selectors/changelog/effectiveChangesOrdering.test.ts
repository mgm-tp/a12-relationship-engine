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

// Covers: sortEffectiveChangesForPersist / the effectiveChanges cross-link ordering fix (defect 6).
// Verifies the sort is total (permutation-independent) and that its entity group key is
// entity-order-insensitive. Priority-primary placement is what makes cross-link delete-before-add
// ordering reliable; the group key and originalIndex are deterministic tiebreaks only.
// saveRequestBuilders.ts's buildLinkRequests emits one persist request per effectiveChanges entry in
// order, so a non-total or entity-order-sensitive sort would translate directly into wrong-order
// persist requests — these tests are the persist-order guard for the cross-link case.
// Note: the permutation test below only detects non-determinism (an unstable/non-total comparator);
// it cannot detect a comparator that is total but semantically wrong.

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { Changelog } from "../../state.js";

import type { OrderedChangeEntry } from "./effectiveChangesOrdering.js";
import { sortEffectiveChangesForPersist } from "./effectiveChangesOrdering.js";

function linkRef(linkId: string, entities: readonly [string, string]): Relationship.LinkRef {
	return {
		id: linkId,
		linkDescriptor: {
			relationshipModel: "TestRel",
			entities: [
				{ role: "source", docRef: entities[0] },
				{ role: "target", docRef: entities[1] }
			]
		}
	};
}

function linkAdded(linkId: string, entities: readonly [string, string]): Changelog.LinkAdded {
	return { kind: "linkAdded", linkId, linkRef: linkRef(linkId, entities) };
}

function linkDeleted(linkId: string, entities: readonly [string, string]): Changelog.LinkDeleted {
	return { kind: "linkDeleted", linkId, linkRef: linkRef(linkId, entities) };
}

function entryAt(index: number, change: Changelog.Change): OrderedChangeEntry {
	return { index, change };
}

function permutationsOf<T>(items: readonly T[]): T[][] {
	if (items.length <= 1) {
		return [items.slice()];
	}

	return items.flatMap((item, itemIndex) => {
		const rest = [...items.slice(0, itemIndex), ...items.slice(itemIndex + 1)];

		return permutationsOf(rest).map((permutation) => [item, ...permutation]);
	});
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.effectiveChangesOrdering", () => {
	test("sort result is independent of input permutation (totality/transitivity property)", () => {
		const entries = [
			entryAt(0, linkAdded("link-a", ["src-1", "tgt-a"])),
			entryAt(1, linkDeleted("link-b", ["src-1", "tgt-b"])),
			entryAt(2, linkAdded("link-c", ["src-2", "tgt-c"])),
			entryAt(3, linkDeleted("link-d", ["src-2", "tgt-d"])),
			entryAt(4, linkAdded("link-e", ["src-3", "tgt-e"]))
		];

		const expectedOrder = sortEffectiveChangesForPersist(entries).map((entry) => entry.index);

		for (const permutation of permutationsOf(entries)) {
			const sortedIndexes = sortEffectiveChangesForPersist(permutation).map((entry) => entry.index);

			expect(sortedIndexes).toEqual(expectedOrder);
		}
	});

	test("3+ links off one source with mixed add/delete: deletions sort before additions within the group", () => {
		const entries = [
			entryAt(0, linkAdded("link-1", ["src-1", "tgt-1"])),
			entryAt(1, linkAdded("link-2", ["src-1", "tgt-2"])),
			entryAt(2, linkDeleted("link-3", ["src-1", "tgt-3"])),
			entryAt(3, linkAdded("link-4", ["src-1", "tgt-4"])),
			entryAt(4, linkDeleted("link-5", ["src-1", "tgt-5"]))
		];

		const sorted = sortEffectiveChangesForPersist(entries);

		expect(sorted.map((entry) => entry.change.kind)).toEqual([
			"linkDeleted",
			"linkDeleted",
			"linkAdded",
			"linkAdded",
			"linkAdded"
		]);
	});

	test("reversed entity order: a link's delete and a same-source add still group and order correctly", () => {
		const entries = [
			entryAt(0, linkAdded("link-1", ["src-1", "tgt-1"])),
			entryAt(1, linkDeleted("link-2", ["tgt-2", "src-1"]))
		];

		const sorted = sortEffectiveChangesForPersist(entries);

		expect(sorted.map((entry) => entry.change.kind)).toEqual(["linkDeleted", "linkAdded"]);
	});

	test("target docRefs sort below the source docRef: delete off one source still sorts before add", () => {
		const entries = [
			entryAt(0, linkDeleted("link-1", ["Contract/9", "Address/9"])),
			entryAt(1, linkAdded("link-2", ["Contract/9", "Address/1"]))
		];

		const sorted = sortEffectiveChangesForPersist(entries);

		expect(sorted.map((entry) => entry.change.kind)).toEqual(["linkDeleted", "linkAdded"]);
	});

	test("shared participant that is not the minimum of either link's entities still resolves delete-before-add", () => {
		const entries = [
			entryAt(0, linkDeleted("link-1", ["Contract/5", "Address/9"])),
			entryAt(1, linkAdded("link-2", ["Address/1", "Contract/5"]))
		];

		const sorted = sortEffectiveChangesForPersist(entries);

		expect(sorted.map((entry) => entry.change.kind)).toEqual(["linkDeleted", "linkAdded"]);
	});

	test("originalIndex tiebreak: two adds sharing (priority, sourceGroupKey) sort by ascending index", () => {
		const entries = [
			entryAt(5, linkAdded("link-1", ["src-1", "tgt-1"])),
			entryAt(2, linkAdded("link-2", ["src-1", "tgt-2"]))
		];

		const sorted = sortEffectiveChangesForPersist(entries);

		expect(sorted.map((entry) => entry.index)).toEqual([2, 5]);
	});

	test("group-key tiebreak: same priority, group-key order opposite of originalIndex order", () => {
		const entries = [
			entryAt(0, linkAdded("link-1", ["src-2", "tgt-1"])),
			entryAt(1, linkAdded("link-2", ["src-1", "tgt-2"]))
		];

		const sorted = sortEffectiveChangesForPersist(entries);

		expect(sorted.map((entry) => entry.index)).toEqual([1, 0]);
	});
});
