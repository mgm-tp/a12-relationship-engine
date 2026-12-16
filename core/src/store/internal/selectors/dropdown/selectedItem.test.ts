// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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
