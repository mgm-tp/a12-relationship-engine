// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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
