// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import { resolveDropdownDataHolder } from "./resolveDropdownDataHolder.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_NAME = "TestRelationship";
const TARGET_ROLE = "targetRole";
const SOURCE_DOC_REF = "source-doc-1";

interface HolderFixture {
	readonly instanceId: string;
	readonly relationshipName: string;
	readonly targetRole: string;
	readonly sourceDocRef: string | null;
}

function dropdownHolder({ instanceId, relationshipName, targetRole, sourceDocRef }: HolderFixture): object {
	return {
		descriptor: { type: "dropdown_selection", feature: "relationship", instanceId },
		slices: {
			uiConfiguration: { relationshipName, targetRole },
			sourceEntity: { docRef: sourceDocRef, role: "sourceRole" }
		},
		data: undefined
	};
}

function stateWithDataHolders(dataHolders: object[]): object {
	return { activities: { [ACTIVITY_ID]: { dataHolders } } };
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.dropdown.resolveDropdownDataHolder", () => {
	test("finds the holder matching the exact triple", () => {
		const holder = dropdownHolder({
			instanceId: "instance-1",
			relationshipName: RELATIONSHIP_NAME,
			targetRole: TARGET_ROLE,
			sourceDocRef: SOURCE_DOC_REF
		});

		const result = resolveDropdownDataHolder(
			ACTIVITY_ID,
			SOURCE_DOC_REF,
			RELATIONSHIP_NAME,
			TARGET_ROLE
		)(stateWithDataHolders([holder]));

		expect(result).toBe(holder);
	});

	test("returns undefined when the relationship name does not match", () => {
		const holder = dropdownHolder({
			instanceId: "instance-1",
			relationshipName: RELATIONSHIP_NAME,
			targetRole: TARGET_ROLE,
			sourceDocRef: SOURCE_DOC_REF
		});

		const result = resolveDropdownDataHolder(
			ACTIVITY_ID,
			SOURCE_DOC_REF,
			"OtherRelationship",
			TARGET_ROLE
		)(stateWithDataHolders([holder]));

		expect(result).toBeUndefined();
	});

	test("returns undefined when the target role does not match", () => {
		const holder = dropdownHolder({
			instanceId: "instance-1",
			relationshipName: RELATIONSHIP_NAME,
			targetRole: TARGET_ROLE,
			sourceDocRef: SOURCE_DOC_REF
		});

		const result = resolveDropdownDataHolder(
			ACTIVITY_ID,
			SOURCE_DOC_REF,
			RELATIONSHIP_NAME,
			"otherRole"
		)(stateWithDataHolders([holder]));

		expect(result).toBeUndefined();
	});

	test("returns undefined when the resolved sourceDocRef does not match and no tier-2 holder exists", () => {
		const holder = dropdownHolder({
			instanceId: "instance-1",
			relationshipName: RELATIONSHIP_NAME,
			targetRole: TARGET_ROLE,
			sourceDocRef: "other-doc"
		});

		const result = resolveDropdownDataHolder(
			ACTIVITY_ID,
			SOURCE_DOC_REF,
			RELATIONSHIP_NAME,
			TARGET_ROLE
		)(stateWithDataHolders([holder]));

		expect(result).toBeUndefined();
	});

	test("returns undefined when the activity has no data holders", () => {
		const result = resolveDropdownDataHolder(
			ACTIVITY_ID,
			SOURCE_DOC_REF,
			RELATIONSHIP_NAME,
			TARGET_ROLE
		)(stateWithDataHolders([]));

		expect(result).toBeUndefined();
	});

	test("returns undefined when the activity is absent from state", () => {
		const result = resolveDropdownDataHolder(
			ACTIVITY_ID,
			SOURCE_DOC_REF,
			RELATIONSHIP_NAME,
			TARGET_ROLE
		)({ activities: {} });

		expect(result).toBeUndefined();
	});

	test("returns undefined immediately when sourceDocRef is undefined, even if a data holder's own source is also unresolved (null)", () => {
		const holder = dropdownHolder({
			instanceId: "instance-1",
			relationshipName: RELATIONSHIP_NAME,
			targetRole: TARGET_ROLE,
			sourceDocRef: null
		});

		const result = resolveDropdownDataHolder(
			ACTIVITY_ID,
			undefined,
			RELATIONSHIP_NAME,
			TARGET_ROLE
		)(stateWithDataHolders([holder]));

		expect(result).toBeUndefined();
	});
});
