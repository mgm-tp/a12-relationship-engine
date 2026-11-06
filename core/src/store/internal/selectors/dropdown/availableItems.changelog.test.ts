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

import { availableItems } from "./availableItems.js";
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

function loadedDocument(docRef: string, document: LoadedDocument["document"]): DocumentGraph.Document {
	return { docRef, document, documentModelName: "M", loadingState: "loaded" };
}

interface StateOptions {
	readonly data?: { readonly availableItems: ReadonlyArray<DropDownItem> };
	readonly changes?: Changelog.Change[];
	readonly documents?: Record<string, DocumentGraph.Document>;
	readonly sourceDocRef?: string | null;
}

function stateWith({ data, changes = [], documents = {}, sourceDocRef = "src-1" }: StateOptions): object {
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
						data: data && {
							selectedItem: undefined,
							availableItems: data.availableItems,
							availableItemsFullCount: data.availableItems.length,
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

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.dropdown.availableItems changelog merge", () => {
	test("dedupes a changelog-added docRef already present in the base list, prepending only new ones", () => {
		const state = stateWith({
			data: { availableItems: [{ docRef: "doc-existing", document: { name: "existing" } }] },
			changes: [linkAdded("link-1", "src-1", "doc-existing"), linkAdded("link-2", "src-1", "doc-new")],
			documents: { "doc-new": loadedDocument("doc-new", { name: "new" }) }
		});

		const result = availableItems(ACTIVITY_ID, "src-1", RELATIONSHIP_NAME, TARGET_ROLE)(state);

		expect(result).toEqual([
			{ docRef: "doc-new", document: { name: "new" }, sourceDocRef: "src-1" },
			{ docRef: "doc-existing", document: { name: "existing" }, sourceDocRef: "src-1" }
		]);
	});

	test("keeps changelog-added items visible even when the data holder has not loaded data yet", () => {
		const state = stateWith({
			data: undefined,
			changes: [linkAdded("link-1", "src-1", "doc-preseeded")],
			documents: { "doc-preseeded": loadedDocument("doc-preseeded", { name: "preseeded" }) }
		});

		const result = availableItems(ACTIVITY_ID, "src-1", RELATIONSHIP_NAME, TARGET_ROLE)(state);

		expect(result).toEqual([{ docRef: "doc-preseeded", document: { name: "preseeded" }, sourceDocRef: "src-1" }]);
	});

	test("drops a changelog-added docRef that does not resolve to a loaded document", () => {
		const state = stateWith({
			data: { availableItems: [] },
			changes: [linkAdded("link-1", "src-1", "doc-unresolved")]
		});

		const result = availableItems(ACTIVITY_ID, "src-1", RELATIONSHIP_NAME, TARGET_ROLE)(state);

		expect(result).toEqual([]);
	});

	test("returns the identical result reference on a second call with the same state reference", () => {
		const state = stateWith({
			data: { availableItems: [{ docRef: "doc-existing", document: { name: "existing" } }] },
			documents: { "doc-existing": loadedDocument("doc-existing", { name: "existing-live" }) }
		});

		const selector = availableItems(ACTIVITY_ID, "src-1", RELATIONSHIP_NAME, TARGET_ROLE);
		const first = selector(state);
		const second = selector(state);

		expect(second).toBe(first);
	});

	test("skips the changelog merge entirely when the only matching data holder's source is still unresolved (null)", () => {
		const state = stateWith({
			data: { availableItems: [{ docRef: "doc-existing", document: { name: "existing" } }] },
			sourceDocRef: null,
			changes: [linkAdded("link-1", "src-1", "doc-widened")],
			documents: { "doc-widened": loadedDocument("doc-widened", { name: "widened" }) }
		});

		const result = availableItems(ACTIVITY_ID, "src-1", RELATIONSHIP_NAME, TARGET_ROLE)(state);

		expect(result).toEqual([]);
	});
});
