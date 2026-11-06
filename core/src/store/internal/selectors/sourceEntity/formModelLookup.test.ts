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

import type { RelationshipUiModel } from "../../../../models/index.js";
import type { RelationshipEngineDataHolder } from "../../dataHolder.js";
import { serializeInstanceId } from "../../utils/instanceId.js";

import { getUiModelId } from "./formModelLookup.js";

function uiConfigurationOf(relationshipName: string): RelationshipUiModel.Content {
	return { relationshipName, targetRole: "targetRole", component: { componentType: "DualPaneSelection" } };
}

function instanceSlices(
	overrides: Partial<RelationshipEngineDataHolder.Slices> = {}
): RelationshipEngineDataHolder.Slices {
	return {
		id: "",
		uiConfiguration: uiConfigurationOf("Rel"),
		sourceEntity: { docRef: null, role: "sourceRole" },
		formModelPath: null,
		...overrides
	};
}

function availableItemsHolder(uiModelId: string): RelationshipEngineDataHolder.AvailableItemsDataHolder {
	return {
		descriptor: { type: "available", feature: "relationship", instanceId: "instance-1" },
		slices: instanceSlices({ id: serializeInstanceId(uiModelId, "component") }),
		dirty: false,
		loadingState: "loaded",
		savingState: "not_saved"
	};
}

function selectedItemsHolder(uiModelId: string): RelationshipEngineDataHolder.SelectedItemsDataHolder {
	return {
		descriptor: { type: "selected", feature: "relationship", instanceId: "instance-1" },
		slices: instanceSlices({ id: serializeInstanceId(uiModelId, "component") }),
		dirty: false,
		loadingState: "loaded",
		savingState: "not_saved"
	};
}

function dropdownSelectionHolder(uiModelId: string): RelationshipEngineDataHolder.DropdownSelectionDataHolder {
	return {
		descriptor: {
			type: "dropdown_selection",
			feature: "relationship",
			instanceId: serializeInstanceId(uiModelId, "component")
		},
		slices: {
			id: serializeInstanceId(uiModelId, "component"),
			uiConfiguration: uiConfigurationOf("Rel"),
			availableItemsQueryModel: "",
			selectedItemQueryModel: "",
			elementRef: "",
			sourceEntity: { docRef: null, role: "sourceRole" },
			searchText: undefined,
			pageNumber: 0,
			isLoading: false
		},
		dirty: false,
		loadingState: "loaded",
		savingState: "not_saved"
	};
}

function unknownHolder(): RelationshipEngineDataHolder.InstanceDataHolder {
	return {
		descriptor: { type: "changelog", feature: "relationship" },
		slices: instanceSlices(),
		dirty: false,
		loadingState: "loaded",
		savingState: "not_saved"
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.sourceEntity.formModelLookup", () => {
	describe("getUiModelId", () => {
		test("AvailableItemsDataHolder → extracts elementId from slices.id", () => {
			expect(getUiModelId(availableItemsHolder("uiModelA"))).toBe("uiModelA");
		});

		test("SelectedItemsDataHolder → extracts elementId from slices.id", () => {
			expect(getUiModelId(selectedItemsHolder("uiModelB"))).toBe("uiModelB");
		});

		test("DropdownSelectionDataHolder → extracts elementId from descriptor.instanceId", () => {
			expect(getUiModelId(dropdownSelectionHolder("uiModelC"))).toBe("uiModelC");
		});

		test("unknown holder type → returns undefined", () => {
			expect(getUiModelId(unknownHolder())).toBeUndefined();
		});
	});
});
