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

import { meta } from "./meta.js";

const ACTIVITY_ID = "test-activity";
const SOURCE_DOC_REF = "source-doc-ref";
const RELATIONSHIP_NAME = "relationship";
const TARGET_ROLE = "targetRole";

function stateWithDropdownDataHolder(instanceId: string | undefined): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				dataHolders: instanceId
					? [
							{
								descriptor: { type: "dropdown_selection", feature: "relationship", instanceId },
								slices: {
									uiConfiguration: { relationshipName: RELATIONSHIP_NAME, targetRole: TARGET_ROLE },
									sourceEntity: { docRef: SOURCE_DOC_REF, role: "sourceRole" },
									searchText: "query",
									pageNumber: 3,
									isLoading: true
								},
								data: {
									selectedItem: undefined,
									availableItems: [],
									availableItemsFullCount: 7,
									links: []
								}
							}
						]
					: []
			}
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.dropdown.meta", () => {
	test("returns the default zero-state when no matching data holder exists", () => {
		const result = meta(
			ACTIVITY_ID,
			SOURCE_DOC_REF,
			RELATIONSHIP_NAME,
			TARGET_ROLE
		)(stateWithDropdownDataHolder(undefined));

		expect(result).toEqual({
			availableItemsFullCount: 0,
			isLoading: false,
			searchText: undefined,
			pageNumber: 0,
			sourceRole: ""
		});
	});

	test("returns the default zero-state when sourceDocRef is undefined, even if a matching data holder exists", () => {
		const result = meta(
			ACTIVITY_ID,
			undefined,
			RELATIONSHIP_NAME,
			TARGET_ROLE
		)(stateWithDropdownDataHolder("instance-1"));

		expect(result).toEqual({
			availableItemsFullCount: 0,
			isLoading: false,
			searchText: undefined,
			pageNumber: 0,
			sourceRole: ""
		});
	});

	test("derives meta state from the data holder's data and slices when populated", () => {
		const result = meta(
			ACTIVITY_ID,
			SOURCE_DOC_REF,
			RELATIONSHIP_NAME,
			TARGET_ROLE
		)(stateWithDropdownDataHolder("instance-1"));

		expect(result).toEqual({
			availableItemsFullCount: 7,
			isLoading: true,
			searchText: "query",
			pageNumber: 3,
			sourceRole: "sourceRole"
		});
	});
});
