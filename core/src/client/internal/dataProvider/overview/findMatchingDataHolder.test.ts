// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { RelationshipEngineDataHolder } from "../../../../store/index.js";

import { findMatchingDataHolder } from "./findMatchingDataHolder.js";

const HOST_SELECTED_MODEL = "HostSelectedOverview";
const EDIT_SELECTED_MODEL = "EditSelectedOverview";
const SHARED_MODEL = "SharedOverview";

describe("findMatchingDataHolder", () => {
	test("resolves the nested holder for the nested overview model, not the host's", () => {
		const hostHolder = buildSelectedHolder("host-instance", HOST_SELECTED_MODEL);
		const nestedHolder = buildSelectedHolder("host-instance__EditModal", EDIT_SELECTED_MODEL);

		const result = findMatchingDataHolder([hostHolder, nestedHolder], EDIT_SELECTED_MODEL, undefined);

		expect(result).toBe(nestedHolder);
	});

	test("resolves the host holder for the host overview model, not the nested one", () => {
		const hostHolder = buildSelectedHolder("host-instance", HOST_SELECTED_MODEL);
		const nestedHolder = buildSelectedHolder("host-instance__EditModal", EDIT_SELECTED_MODEL);

		const result = findMatchingDataHolder([hostHolder, nestedHolder], HOST_SELECTED_MODEL, undefined);

		expect(result).toBe(hostHolder);
	});

	test("resolves by descriptor when given, ignoring the overview model id entirely", () => {
		const hostHolder = buildSelectedHolder("host-instance", HOST_SELECTED_MODEL);
		const nestedHolder = buildSelectedHolder("host-instance__EditModal", EDIT_SELECTED_MODEL);

		const result = findMatchingDataHolder([hostHolder, nestedHolder], HOST_SELECTED_MODEL, nestedHolder.descriptor);

		expect(result).toBe(nestedHolder);
	});

	test("resolves the nested holder by descriptor when host and nested share one overview model", () => {
		const hostHolder = buildSelectedHolder("host-instance", SHARED_MODEL);
		const nestedHolder = buildSelectedHolder("host-instance__EditModal", SHARED_MODEL);

		const result = findMatchingDataHolder([hostHolder, nestedHolder], SHARED_MODEL, nestedHolder.descriptor);

		expect(result).toBe(nestedHolder);
	});

	test("resolves the host holder by descriptor under the same shared overview model", () => {
		const hostHolder = buildSelectedHolder("host-instance", SHARED_MODEL);
		const nestedHolder = buildSelectedHolder("host-instance__EditModal", SHARED_MODEL);

		const result = findMatchingDataHolder([hostHolder, nestedHolder], SHARED_MODEL, hostHolder.descriptor);

		expect(result).toBe(hostHolder);
	});

	test("prefers the host instance when a descriptor-less request matches both", () => {
		const hostHolder = buildSelectedHolder("host-instance", SHARED_MODEL);
		const nestedHolder = buildSelectedHolder("host-instance__EditModal", SHARED_MODEL);

		const result = findMatchingDataHolder([nestedHolder, hostHolder], SHARED_MODEL, undefined);

		expect(result).toBe(hostHolder);
	});

	test("still resolves a nested-only overview model without a descriptor", () => {
		const hostHolder = buildSelectedHolder("host-instance", HOST_SELECTED_MODEL);
		const nestedHolder = buildSelectedHolder("host-instance__EditModal", EDIT_SELECTED_MODEL);

		const result = findMatchingDataHolder([hostHolder, nestedHolder], EDIT_SELECTED_MODEL, undefined);

		expect(result).toBe(nestedHolder);
	});

	test("returns undefined when no holder matches", () => {
		const hostHolder = buildSelectedHolder("host-instance", HOST_SELECTED_MODEL);
		const nestedHolder = buildSelectedHolder("host-instance__EditModal", EDIT_SELECTED_MODEL);

		const result = findMatchingDataHolder([hostHolder, nestedHolder], "UnknownOverviewModel", undefined);

		expect(result).toBeUndefined();
	});
});

function buildSelectedHolder(
	instanceId: string,
	selectedItemsOverviewModel: string
): RelationshipEngineDataHolder.SelectedItemsDataHolder {
	return {
		descriptor: { type: "selected", feature: "relationship", instanceId },
		dirty: false,
		busy: true,
		loadingState: "loading",
		savingState: "not_saved",
		slices: {
			id: instanceId,
			uiConfiguration: {
				relationshipName: "ProductCategory",
				targetRole: "category",
				component: {
					componentType: "DualPaneSelection",
					selectedItemsOverviewModel
				}
			},
			sourceEntity: { docRef: null, role: "source" },
			formModelPath: null
		},
		data: {} as RelationshipEngineDataHolder.SelectedItemsDataHolder["data"]
	};
}
