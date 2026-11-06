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
