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
