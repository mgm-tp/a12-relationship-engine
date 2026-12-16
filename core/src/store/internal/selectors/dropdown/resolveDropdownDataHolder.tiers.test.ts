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

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.dropdown.resolveDropdownDataHolder — tier-1 ordering", () => {
	test("picks the first holder in data holder order when two siblings share relationship/role/sourceDocRef", () => {
		const first = dropdownHolder({
			instanceId: "instance-1",
			relationshipName: RELATIONSHIP_NAME,
			targetRole: TARGET_ROLE,
			sourceDocRef: SOURCE_DOC_REF
		});
		const second = dropdownHolder({
			instanceId: "instance-2",
			relationshipName: RELATIONSHIP_NAME,
			targetRole: TARGET_ROLE,
			sourceDocRef: SOURCE_DOC_REF
		});

		// Deliberate, accepted limitation: the triple cannot disambiguate two UI models configured
		// identically, so the first data holder in activity order wins (mirrors availableItems.test.ts).
		const result = resolveDropdownDataHolder(
			ACTIVITY_ID,
			SOURCE_DOC_REF,
			RELATIONSHIP_NAME,
			TARGET_ROLE
		)(stateWithDataHolders([first, second]));

		expect(result).toBe(first);
	});
});
