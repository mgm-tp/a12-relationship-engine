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

// Covers the exclude-mode-gated Document Graph fallback that replaced attachInheritedLinkTarget (A12RE-297).

import { vi, test, expect, describe, afterEach } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { Changelog, DocumentGraph } from "../../state.js";
import * as ModelBase from "../model/base.js";

import { draftingLinks } from "./drafting.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "CategoryCategory";
const PARENT_ROLE = "ParentCategory";

function inheritedLinkAdded(overrides: Partial<Changelog.LinkAdded> = {}): Changelog.LinkAdded {
	const linkDescriptor: Relationship.LinkDescriptor = {
		relationshipModel: RELATIONSHIP_MODEL,
		entities: [
			{ role: PARENT_ROLE, docRef: "parent-doc" },
			{ role: "ChildCategory", docRef: "child-doc" }
		]
	};

	return {
		kind: "linkAdded",
		linkId: "link-1",
		linkRef: { id: "link-1", linkDescriptor },
		inherited: true,
		...overrides
	};
}

function loadedDocumentGraph(document: object = { name: "Parent" }): DocumentGraph {
	return {
		documents: {
			byDocRef: {
				"parent-doc": { docRef: "parent-doc", loadingState: "loaded", document, documentModelName: "CategoryDoc" }
			}
		},
		links: { byId: {}, linkIdsByDocId: {} },
		changelogIndex: 0
	};
}

function missingDocumentGraph(): DocumentGraph {
	return {
		documents: { byDocRef: { "parent-doc": { docRef: "parent-doc", loadingState: "missing" } } },
		links: { byId: {}, linkIdsByDocId: {} },
		changelogIndex: 0
	};
}

function stateWithChangelogAndGraph(changes: Changelog.Change[], graph?: DocumentGraph): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				dataHolders: [
					{ descriptor: { type: "changelog", feature: "relationship" }, data: { changes, checkpoints: [] } },
					...(graph
						? [{ descriptor: { type: "document_graph", feature: "relationship" }, data: graph, slices: {} }]
						: [])
				]
			}
		}
	};
}

function stubExcludeMode(value: boolean): void {
	vi.spyOn(ModelBase, "isExcludeMode").mockReturnValue(() => value);
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe("draftingLinks — exclude-mode-gated Document Graph fallback for the inherited parent link", () => {
	test("synthesizes a row from a loaded Document Graph node when the changelog carries no snapshot and exclude mode is on", () => {
		stubExcludeMode(true);
		const state = stateWithChangelogAndGraph([inheritedLinkAdded()], loadedDocumentGraph());

		expect(draftingLinks(ACTIVITY_ID, "child-doc", RELATIONSHIP_MODEL, PARENT_ROLE)(state)).toEqual([
			{
				linkId: "link-1",
				targetDocRef: "parent-doc",
				targetDocument: { name: "Parent" },
				targetDocumentModelName: "CategoryDoc"
			}
		]);
	});

	test("prefers the changelog snapshot over a Document Graph node holding a different document", () => {
		stubExcludeMode(true);
		const patched = inheritedLinkAdded({
			targetDocument: { name: "Snapshot" },
			targetDocumentModelName: "SnapshotModel"
		});
		const state = stateWithChangelogAndGraph([patched], loadedDocumentGraph({ name: "GraphDocument" }));

		expect(draftingLinks(ACTIVITY_ID, "child-doc", RELATIONSHIP_MODEL, PARENT_ROLE)(state)).toEqual([
			{
				linkId: "link-1",
				targetDocRef: "parent-doc",
				targetDocument: { name: "Snapshot" },
				targetDocumentModelName: "SnapshotModel"
			}
		]);
	});

	test("returns zero entries when the Document Graph node is missing", () => {
		stubExcludeMode(true);
		const state = stateWithChangelogAndGraph([inheritedLinkAdded()], missingDocumentGraph());

		expect(draftingLinks(ACTIVITY_ID, "child-doc", RELATIONSHIP_MODEL, PARENT_ROLE)(state)).toEqual([]);
	});

	test("returns zero entries when no Document Graph data holder exists", () => {
		stubExcludeMode(true);
		const state = stateWithChangelogAndGraph([inheritedLinkAdded()]);

		expect(draftingLinks(ACTIVITY_ID, "child-doc", RELATIONSHIP_MODEL, PARENT_ROLE)(state)).toEqual([]);
	});

	test("returns zero entries in non-exclude mode even though a loaded Document Graph node exists (avoids duplicating the live selectingDocs row)", () => {
		stubExcludeMode(false);
		const state = stateWithChangelogAndGraph([inheritedLinkAdded()], loadedDocumentGraph());

		expect(draftingLinks(ACTIVITY_ID, "child-doc", RELATIONSHIP_MODEL, PARENT_ROLE)(state)).toEqual([]);
	});

	test("still excludes a linkDeleted entry after the guard move, even with a loaded Document Graph node available", () => {
		stubExcludeMode(true);
		const link = inheritedLinkAdded();
		const deleted: Changelog.LinkDeleted = { kind: "linkDeleted", linkId: link.linkId, linkRef: link.linkRef };
		const state = stateWithChangelogAndGraph([link, deleted], loadedDocumentGraph());

		expect(draftingLinks(ACTIVITY_ID, "child-doc", RELATIONSHIP_MODEL, PARENT_ROLE)(state)).toEqual([]);
	});

	test("returns zero entries for a non-inherited, snapshot-less linkAdded in exclude mode even with a loaded Document Graph node available", () => {
		stubExcludeMode(true);
		const link = inheritedLinkAdded({ inherited: false });
		const state = stateWithChangelogAndGraph([link], loadedDocumentGraph());

		expect(draftingLinks(ACTIVITY_ID, "child-doc", RELATIONSHIP_MODEL, PARENT_ROLE)(state)).toEqual([]);
	});

	test("still excludes a target already covered by docAdded after the guard move, even with a loaded Document Graph node available", () => {
		stubExcludeMode(true);
		const link = inheritedLinkAdded();
		const docAdded: Changelog.DocAdded = {
			kind: "docAdded",
			docRef: "parent-doc",
			document: { name: "Drafted" },
			documentModelName: "CategoryDoc"
		};
		const state = stateWithChangelogAndGraph([link, docAdded], loadedDocumentGraph());

		expect(draftingLinks(ACTIVITY_ID, "child-doc", RELATIONSHIP_MODEL, PARENT_ROLE)(state)).toEqual([]);
	});
});
