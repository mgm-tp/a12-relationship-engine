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

interface HolderFixture {
	readonly instanceId: string;
	readonly sourceDocRef: string | null;
}

function dropdownHolder({ instanceId, sourceDocRef }: HolderFixture): object {
	return {
		descriptor: { type: "dropdown_selection", feature: "relationship", instanceId },
		slices: {
			uiConfiguration: { relationshipName: RELATIONSHIP_NAME, targetRole: TARGET_ROLE },
			sourceEntity: { docRef: sourceDocRef, role: "sourceRole" }
		},
		data: undefined
	};
}

function stateWithDataHolders(dataHolders: object[]): object {
	return { activities: { [ACTIVITY_ID]: { dataHolders } } };
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.dropdown.resolveDropdownDataHolder — CDM-repeat siblings", () => {
	const siblingWithDocA = dropdownHolder({ instanceId: "instance-a", sourceDocRef: "doc-a" });
	const siblingWithDocB = dropdownHolder({ instanceId: "instance-b", sourceDocRef: "doc-b" });
	const state = stateWithDataHolders([siblingWithDocA, siblingWithDocB]);

	test("resolves only the sibling whose resolved sourceDocRef matches the query, never the other", () => {
		const resultForDocA = resolveDropdownDataHolder(ACTIVITY_ID, "doc-a", RELATIONSHIP_NAME, TARGET_ROLE)(state);
		const resultForDocB = resolveDropdownDataHolder(ACTIVITY_ID, "doc-b", RELATIONSHIP_NAME, TARGET_ROLE)(state);

		expect(resultForDocA).toBe(siblingWithDocA);
		expect(resultForDocB).toBe(siblingWithDocB);
	});

	test("resolves undefined for a query matching neither sibling's sourceDocRef, never first-wins cross-wiring", () => {
		const result = resolveDropdownDataHolder(ACTIVITY_ID, "doc-c", RELATIONSHIP_NAME, TARGET_ROLE)(state);

		expect(result).toBeUndefined();
	});

	test("resolves undefined for a query against an unresolved sibling, never a same-role neighbour's holder", () => {
		const unresolvedSibling = dropdownHolder({ instanceId: "instance-c", sourceDocRef: null });
		const stateWithUnresolvedSibling = stateWithDataHolders([siblingWithDocA, unresolvedSibling]);

		const result = resolveDropdownDataHolder(
			ACTIVITY_ID,
			"doc-a",
			RELATIONSHIP_NAME,
			TARGET_ROLE
		)(stateWithUnresolvedSibling);

		expect(result).toBe(siblingWithDocA);

		const unresolvedQueryResult = resolveDropdownDataHolder(
			ACTIVITY_ID,
			"doc-unresolved-placeholder",
			RELATIONSHIP_NAME,
			TARGET_ROLE
		)(stateWithUnresolvedSibling);

		expect(unresolvedQueryResult).toBeUndefined();
	});
});
