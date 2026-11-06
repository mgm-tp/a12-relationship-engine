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

import { selectedItem } from "./selectedItem.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_NAME = "TestRelationship";
const TARGET_ROLE = "targetRole";
const SOURCE_DOC_REF = "src-1";

function dropdownHolder(instanceId: string, sourceDocRef: string | null, docRef: string, name: string): object {
	return {
		descriptor: { type: "dropdown_selection", feature: "relationship", instanceId },
		slices: {
			uiConfiguration: { relationshipName: RELATIONSHIP_NAME, targetRole: TARGET_ROLE },
			sourceEntity: { docRef: sourceDocRef, role: "sourceRole" }
		},
		data: {
			selectedItem: { docRef, document: { name } },
			availableItems: [{ docRef, document: { name } }],
			availableItemsFullCount: 1,
			links: []
		}
	};
}

function stateWithHolders(...holders: object[]): object {
	return { activities: { [ACTIVITY_ID]: { dataHolders: holders } } };
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.dropdown.selectedItem", () => {
	test("resolves the matching data holder's persisted selection by the (sourceDocRef, relationshipName, targetRole) triple", () => {
		const state = stateWithHolders(dropdownHolder("instance-1", SOURCE_DOC_REF, "doc-1", "one"));

		const result = selectedItem(ACTIVITY_ID, SOURCE_DOC_REF, RELATIONSHIP_NAME, TARGET_ROLE)(state);

		expect(result).toEqual({ docRef: "doc-1", document: { name: "one" }, sourceDocRef: SOURCE_DOC_REF });
	});

	test("returns undefined when no data holder matches the relationship name", () => {
		const state = stateWithHolders(dropdownHolder("instance-1", SOURCE_DOC_REF, "doc-1", "one"));

		const result = selectedItem(ACTIVITY_ID, SOURCE_DOC_REF, "OtherRelationship", TARGET_ROLE)(state);

		expect(result).toBeUndefined();
	});

	test("returns undefined when no data holder matches the target role", () => {
		const state = stateWithHolders(dropdownHolder("instance-1", SOURCE_DOC_REF, "doc-1", "one"));

		const result = selectedItem(ACTIVITY_ID, SOURCE_DOC_REF, RELATIONSHIP_NAME, "otherRole")(state);

		expect(result).toBeUndefined();
	});

	test("picks the first matching data holder in data-holder order when two data holders share the exact triple", () => {
		const state = stateWithHolders(
			dropdownHolder("instance-1", SOURCE_DOC_REF, "doc-1", "one"),
			dropdownHolder("instance-2", SOURCE_DOC_REF, "doc-2", "two")
		);

		// Two dropdown UI models can legitimately declare the same relationship + target role
		// (e.g. two dropdowns rendering the same relationship in different regions). This is an
		// accepted, documented limitation — not a bug — and this test pins that first-match-wins
		// behavior deliberately.
		const result = selectedItem(ACTIVITY_ID, SOURCE_DOC_REF, RELATIONSHIP_NAME, TARGET_ROLE)(state);

		expect(result).toEqual({ docRef: "doc-1", document: { name: "one" }, sourceDocRef: SOURCE_DOC_REF });
	});

	test("returns undefined when the only matching data holder's source is still unresolved (null)", () => {
		const state = stateWithHolders(dropdownHolder("instance-1", null, "doc-1", "one"));

		const result = selectedItem(ACTIVITY_ID, SOURCE_DOC_REF, RELATIONSHIP_NAME, TARGET_ROLE)(state);

		expect(result).toBeUndefined();
	});

	test("two data holders sharing relationship+targetRole but different sources each resolve to their own selection", () => {
		const state = stateWithHolders(
			dropdownHolder("instance-a", "src-a", "doc-a", "a"),
			dropdownHolder("instance-b", "src-b", "doc-b", "b")
		);

		const resultA = selectedItem(ACTIVITY_ID, "src-a", RELATIONSHIP_NAME, TARGET_ROLE)(state);
		const resultB = selectedItem(ACTIVITY_ID, "src-b", RELATIONSHIP_NAME, TARGET_ROLE)(state);

		expect(resultA).toEqual({ docRef: "doc-a", document: { name: "a" }, sourceDocRef: "src-a" });
		expect(resultB).toEqual({ docRef: "doc-b", document: { name: "b" }, sourceDocRef: "src-b" });
	});

	test("returns undefined when the activity has no dropdown data holders", () => {
		const result = selectedItem(ACTIVITY_ID, SOURCE_DOC_REF, RELATIONSHIP_NAME, TARGET_ROLE)(stateWithHolders());

		expect(result).toBeUndefined();
	});

	test("returns undefined when sourceDocRef is undefined, even if a data holder's own source is also unresolved (null)", () => {
		const state = stateWithHolders(dropdownHolder("instance-1", null, "doc-1", "one"));

		const result = selectedItem(ACTIVITY_ID, undefined, RELATIONSHIP_NAME, TARGET_ROLE)(state);

		expect(result).toBeUndefined();
	});
});
