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

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { Changelog, DocumentGraph } from "../../state.js";
import type { LoadedDocument } from "../documentGraph/utils.js";

import { selectedItem } from "./selectedItem.js";
import type { DropDownItem } from "./types.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_NAME = "TestRelationship";
const TARGET_ROLE = "targetRole";
const SOURCE_ROLE = "sourceRole";
const INSTANCE_ID = "instance-1";

function makeLinkRef(linkId: string, sourceDocRef: string, targetDocRef: string): Relationship.LinkRef {
	return {
		id: linkId,
		linkDescriptor: {
			relationshipModel: RELATIONSHIP_NAME,
			entities: [
				{ role: SOURCE_ROLE, docRef: sourceDocRef },
				{ role: TARGET_ROLE, docRef: targetDocRef }
			]
		}
	};
}

function linkAdded(linkId: string, sourceDocRef: string, targetDocRef: string): Changelog.LinkAdded {
	return { kind: "linkAdded", linkId, linkRef: makeLinkRef(linkId, sourceDocRef, targetDocRef) };
}

function linkDeleted(linkId: string, sourceDocRef: string, targetDocRef: string): Changelog.LinkDeleted {
	return { kind: "linkDeleted", linkId, linkRef: makeLinkRef(linkId, sourceDocRef, targetDocRef) };
}

function loadedDocument(docRef: string, document: LoadedDocument["document"]): DocumentGraph.Document {
	return { docRef, document, documentModelName: "M", loadingState: "loaded" };
}

interface StateOptions {
	readonly selectedItem?: DropDownItem;
	readonly availableItems?: ReadonlyArray<DropDownItem>;
	readonly changes?: Changelog.Change[];
	readonly documents?: Record<string, DocumentGraph.Document>;
	readonly sourceDocRef?: string | null;
}

function stateWith({
	selectedItem: selected,
	availableItems = [],
	changes = [],
	documents = {},
	sourceDocRef = "src-1"
}: StateOptions): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				dataHolders: [
					{
						descriptor: { type: "dropdown_selection", feature: "relationship", instanceId: INSTANCE_ID },
						slices: {
							uiConfiguration: { relationshipName: RELATIONSHIP_NAME, targetRole: TARGET_ROLE },
							sourceEntity: { docRef: sourceDocRef, role: SOURCE_ROLE }
						},
						data: {
							selectedItem: selected,
							availableItems,
							availableItemsFullCount: availableItems.length,
							links: []
						}
					},
					{
						descriptor: { type: "changelog", feature: "relationship" },
						data: { changes, checkpoints: [] }
					},
					{
						descriptor: { type: "document_graph", feature: "relationship" },
						data: {
							documents: { byDocRef: documents },
							links: { byId: {}, linkIdsByDocId: {} },
							changelogIndex: 0
						}
					}
				]
			}
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.dropdown.selectedItem lifecycle", () => {
	test("pending addition takes priority over the persisted selection", () => {
		const state = stateWith({
			selectedItem: { docRef: "doc-old", document: { name: "old" } },
			availableItems: [{ docRef: "doc-old", document: { name: "old" } }],
			changes: [linkAdded("link-1", "src-1", "doc-new")],
			documents: { "doc-new": loadedDocument("doc-new", { name: "new" }) }
		});

		const result = selectedItem(ACTIVITY_ID, "src-1", RELATIONSHIP_NAME, TARGET_ROLE)(state);

		expect(result).toEqual({ docRef: "doc-new", document: { name: "new" }, sourceDocRef: "src-1" });
	});

	test("clears the persisted selection when it was removed (deleted without a prior add)", () => {
		const state = stateWith({
			selectedItem: { docRef: "doc-removed", document: { name: "removed" } },
			changes: [linkDeleted("link-1", "src-1", "doc-removed")]
		});

		const result = selectedItem(ACTIVITY_ID, "src-1", RELATIONSHIP_NAME, TARGET_ROLE)(state);

		expect(result).toBeUndefined();
	});

	test("clears the persisted selection when it was withdrawn (added then deleted)", () => {
		const state = stateWith({
			selectedItem: { docRef: "doc-withdrawn", document: { name: "withdrawn" } },
			changes: [linkAdded("link-1", "src-1", "doc-withdrawn"), linkDeleted("link-1", "src-1", "doc-withdrawn")]
		});

		const result = selectedItem(ACTIVITY_ID, "src-1", RELATIONSHIP_NAME, TARGET_ROLE)(state);

		expect(result).toBeUndefined();
	});

	test("keeps the persisted selection when no lifecycle change affects it", () => {
		const state = stateWith({
			selectedItem: { docRef: "doc-stable", document: { name: "stable" } }
		});

		const result = selectedItem(ACTIVITY_ID, "src-1", RELATIONSHIP_NAME, TARGET_ROLE)(state);

		expect(result).toEqual({ docRef: "doc-stable", document: { name: "stable" }, sourceDocRef: "src-1" });
	});

	test("returns the identical result reference on a second call with the same state reference", () => {
		const state = stateWith({
			selectedItem: { docRef: "doc-stable", document: { name: "stable" } },
			documents: { "doc-stable": loadedDocument("doc-stable", { name: "stable-live" }) }
		});

		const selector = selectedItem(ACTIVITY_ID, "src-1", RELATIONSHIP_NAME, TARGET_ROLE);
		const first = selector(state);
		const second = selector(state);

		expect(second).toBe(first);
	});

	test("returns undefined when the only matching data holder's source is still unresolved (null)", () => {
		const state = stateWith({
			selectedItem: { docRef: "doc-stable", document: { name: "stable" } },
			sourceDocRef: null,
			changes: [linkDeleted("link-1", "src-1", "doc-stable")]
		});

		const result = selectedItem(ACTIVITY_ID, "src-1", RELATIONSHIP_NAME, TARGET_ROLE)(state);

		expect(result).toBeUndefined();
	});
});
