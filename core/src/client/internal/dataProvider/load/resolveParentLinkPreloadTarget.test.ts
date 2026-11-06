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

import type { Activity } from "@com.mgmtp.a12.client/client-core";

import type { RelationshipUiModel } from "../../../../models/index.js";
import type { RelationshipEngineDataHolder } from "../../../../store/index.js";

import { resolveParentLinkPreloadTarget } from "./resolveParentLinkPreloadTarget.js";

const RELATIONSHIP_NAME = "PostAddress";
const TARGET_ROLE = "targetRole";
const SOURCE_ROLE = "sourceRole";

const PARENT_LINK_ACTIVITY_DESCRIPTOR = {
	parentInstance: "ParentDocModel/1",
	parentRelationshipName: RELATIONSHIP_NAME,
	parentRelationshipRole: TARGET_ROLE
};

function dropdownSlices(sourceDocRef: string | null): RelationshipEngineDataHolder.DropdownSelectionDataHolder.Slices {
	const uiConfiguration: RelationshipUiModel.Content = {
		relationshipName: RELATIONSHIP_NAME,
		targetRole: TARGET_ROLE,
		component: { componentType: "DropDownSelection" }
	};

	return {
		id: "instance-1",
		uiConfiguration,
		availableItemsQueryModel: "AvailableItemsQM",
		selectedItemQueryModel: "SelectedItemQM",
		elementRef: "elementRef",
		sourceEntity: { docRef: sourceDocRef, role: SOURCE_ROLE },
		searchText: undefined,
		pageNumber: 0,
		isLoading: false
	};
}

describe("com.mgmtp.a12.relationshipengine-core.client.dataProvider.load.resolveParentLinkPreloadTarget", () => {
	test("non-ParentLinkDescriptor activity descriptor returns undefined", () => {
		const activityDescriptor = { someOtherShape: true } as unknown as Activity.Descriptor;

		expect(resolveParentLinkPreloadTarget(activityDescriptor, dropdownSlices("Source/1"))).toBeUndefined();
	});

	test("parent-link descriptor whose relationship/role do not match the holder returns undefined", () => {
		const activityDescriptor = {
			parentInstance: "ParentDocModel/1",
			parentRelationshipName: "OtherRelationship",
			parentRelationshipRole: "otherRole"
		} as unknown as Activity.Descriptor;

		expect(resolveParentLinkPreloadTarget(activityDescriptor, dropdownSlices("Source/1"))).toBeUndefined();
	});

	test("matching descriptor with a resolved sourceDocRef returns a tuple ordered [sourceDocRef, relationshipName, targetRole]", () => {
		const activityDescriptor = PARENT_LINK_ACTIVITY_DESCRIPTOR as unknown as Activity.Descriptor;

		const target = resolveParentLinkPreloadTarget(activityDescriptor, dropdownSlices("Source/1"));

		expect(target).toEqual(["Source/1", RELATIONSHIP_NAME, TARGET_ROLE]);
	});

	test("matching descriptor with a null docRef returns undefined", () => {
		const activityDescriptor = PARENT_LINK_ACTIVITY_DESCRIPTOR as unknown as Activity.Descriptor;

		expect(resolveParentLinkPreloadTarget(activityDescriptor, dropdownSlices(null))).toBeUndefined();
	});

	test("matching descriptor with an empty-string docRef returns undefined", () => {
		const activityDescriptor = PARENT_LINK_ACTIVITY_DESCRIPTOR as unknown as Activity.Descriptor;

		expect(resolveParentLinkPreloadTarget(activityDescriptor, dropdownSlices(""))).toBeUndefined();
	});
});
