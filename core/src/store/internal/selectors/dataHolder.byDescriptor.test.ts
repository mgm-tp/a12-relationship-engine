// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import { RelationshipEngineDataHolder } from "../dataHolder.js";

import { DataHolderSelectors } from "./dataHolder.js";

const ACTIVITY_ID = "test-activity";
const INSTANCE_ID = "instance-1";

const SLICES = {
	id: "slices-1",
	uiConfiguration: {},
	sourceEntity: { docRef: "src-1", role: "sourceRole" },
	formModelPath: null
};

function stateWith(dataHolders: ReadonlyArray<DeepPartial<{ descriptor: object }>>): object {
	return {
		activities: {
			[ACTIVITY_ID]: { dataHolders }
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.dataHolder.byDescriptor", () => {
	test("returns the holder whose descriptor deep-equals the supplied descriptor", () => {
		const availableHolder = {
			descriptor: { type: "available", feature: "relationship", instanceId: INSTANCE_ID },
			slices: SLICES,
			data: { availableItems: [] }
		};
		const selectedHolder = {
			descriptor: { type: "selected", feature: "relationship", instanceId: INSTANCE_ID },
			slices: SLICES,
			data: { selectedItem: undefined }
		};
		const state = stateWith([availableHolder, selectedHolder]);

		const result = DataHolderSelectors.byDescriptor(
			ACTIVITY_ID,
			{ type: "available", feature: "relationship", instanceId: INSTANCE_ID },
			RelationshipEngineDataHolder.AvailableItemsDataHolder.isInstance
		)(state);

		expect(result).toBe(availableHolder);
	});

	test("returns undefined when no descriptor matches", () => {
		const availableHolder = {
			descriptor: { type: "available", feature: "relationship", instanceId: INSTANCE_ID },
			slices: SLICES,
			data: { availableItems: [] }
		};
		const state = stateWith([availableHolder]);

		const result = DataHolderSelectors.byDescriptor(ACTIVITY_ID, {
			type: "available",
			feature: "relationship",
			instanceId: "other-instance"
		})(state);

		expect(result).toBeUndefined();
	});

	test("returns undefined when the descriptor matches but the guard rejects the holder", () => {
		const availableHolder = {
			descriptor: { type: "available", feature: "relationship", instanceId: INSTANCE_ID },
			slices: SLICES,
			data: { availableItems: [] }
		};
		const state = stateWith([availableHolder]);

		const result = DataHolderSelectors.byDescriptor(
			ACTIVITY_ID,
			{ type: "available", feature: "relationship", instanceId: INSTANCE_ID },
			RelationshipEngineDataHolder.SelectedItemsDataHolder.isInstance
		)(state);

		expect(result).toBeUndefined();
	});

	test("returns the matched holder unnarrowed when the guard overload is not used", () => {
		const availableHolder = {
			descriptor: { type: "available", feature: "relationship", instanceId: INSTANCE_ID },
			slices: SLICES,
			data: { availableItems: [] }
		};
		const state = stateWith([availableHolder]);

		const result = DataHolderSelectors.byDescriptor(ACTIVITY_ID, {
			type: "available",
			feature: "relationship",
			instanceId: INSTANCE_ID
		})(state);

		expect(result).toBe(availableHolder);
	});

	test("returns undefined when the supplied descriptor has an extra key vs. the holder's descriptor", () => {
		const availableHolder = {
			descriptor: { type: "available", feature: "relationship", instanceId: INSTANCE_ID },
			slices: SLICES,
			data: { availableItems: [] }
		};
		const state = stateWith([availableHolder]);

		const result = DataHolderSelectors.byDescriptor(ACTIVITY_ID, {
			type: "available",
			feature: "relationship",
			instanceId: INSTANCE_ID,
			extra: "unexpected"
		})(state);

		expect(result).toBeUndefined();
	});
});
