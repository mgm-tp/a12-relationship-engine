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
