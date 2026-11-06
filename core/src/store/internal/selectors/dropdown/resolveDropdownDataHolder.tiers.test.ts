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
