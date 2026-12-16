// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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
