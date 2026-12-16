// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// Covers: DocumentSelectors.docRef — drafting-document priority branch (documentGraph/drafting.ts,
// orchestrated by documentGraph/docRef.ts). Boundary-traversal/link-resolution branches live in
// docRef.boundaries.test.ts.

import { test, expect, describe } from "vitest";

import type { EntityInstancePath } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import type { RelationshipEngineDataHolder } from "../../dataHolder.js";
import { DocumentGraph } from "../../state.js";

import { docRef } from "./index.js";

const ACTIVITY_ID = "test-activity";

function path(...segments: [string, number][]): EntityInstancePath {
	return segments.map(([elementName, index]) => ({ elementName, index }));
}

function draftingDataHolder(
	row: RelationshipEngineDataHolder.ActiveDetachedRepeatRow
): DeepPartial<RelationshipEngineDataHolder.SelectedItemsDataHolder> {
	return {
		descriptor: { type: "selected", feature: "relationship", instanceId: "instance-1" },
		slices: {
			id: "id-1",
			uiConfiguration: {},
			sourceEntity: { docRef: null, role: "sourceRole" },
			formModelPath: null,
			activeDetachedRepeatRow: row
		}
	};
}

function stateWith(dataHolders: object[], rootDocRef?: string): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				descriptor: { type: "selected", feature: "relationship", instance: rootDocRef },
				dataHolders
			}
		},
		models: {
			applicationModel: { content: { modules: [] } },
			modelGraph: { documentModels: [], composeDocumentModels: [], relationshipModels: [] },
			models: {}
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.document.docRef", () => {
	test("resolves via the active detached-repeat row when the path is under an in-flight DetachedRepeat add-before-commit row", () => {
		const row: RelationshipEngineDataHolder.ActiveDetachedRepeatRow = {
			rowInstancePath: path(["addresses", 2]),
			docRef: "drafting/1",
			documentModelName: "AddressModel"
		};
		const entityInstancePath = path(["addresses", 2], ["street", 1]);

		const result = docRef(ACTIVITY_ID, entityInstancePath)(stateWith([draftingDataHolder(row)]));

		expect(result).toEqual({
			docRef: "drafting/1",
			documentModelName: "AddressModel",
			targetInstancePath: "/street[1]"
		});
	});

	test("picks the active detached-repeat row with the longest matching prefix when several are in flight", () => {
		const shortRow: RelationshipEngineDataHolder.ActiveDetachedRepeatRow = {
			rowInstancePath: path(["addresses", 2]),
			docRef: "drafting/short",
			documentModelName: "AddressModel"
		};
		const longRow: RelationshipEngineDataHolder.ActiveDetachedRepeatRow = {
			rowInstancePath: path(["addresses", 2], ["subAddresses", 1]),
			docRef: "drafting/long",
			documentModelName: "SubAddressModel"
		};
		const entityInstancePath = path(["addresses", 2], ["subAddresses", 1], ["street", 1]);

		const state = stateWith([draftingDataHolder(shortRow), draftingDataHolder(longRow)]);
		const result = docRef(ACTIVITY_ID, entityInstancePath)(state);

		expect(result).toEqual({
			docRef: "drafting/long",
			documentModelName: "SubAddressModel",
			targetInstancePath: "/street[1]"
		});
	});

	test("falls through to the no-document-graph fallback when the path doesn't match any active detached-repeat row's prefix", () => {
		const row: RelationshipEngineDataHolder.ActiveDetachedRepeatRow = {
			rowInstancePath: path(["addresses", 2]),
			docRef: "drafting/1",
			documentModelName: "AddressModel"
		};
		const entityInstancePath = path(["otherGroup", 1]);

		const result = docRef(
			ACTIVITY_ID,
			entityInstancePath
		)(stateWith([draftingDataHolder(row)], DocumentGraph.ROOT_DOC_REF));

		expect(result).toBeUndefined();
	});
});
