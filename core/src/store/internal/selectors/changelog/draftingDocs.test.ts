// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// Covers: ChangelogSelectors.draftingDocs — the two-pass docAdded/linkAdded correlation.

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { Changelog } from "../../state.js";

import { draftingDocs } from "./drafting.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "TestRel";
const SOURCE_ROLE = "source";
const TARGET_ROLE = "target";

const drafted = (state: object, sourceDocRef?: string) =>
	draftingDocs(ACTIVITY_ID, sourceDocRef, RELATIONSHIP_MODEL, TARGET_ROLE)(state);

function makeLinkRef(linkId: string, sourceDocRef: string, targetDocRef: string): Relationship.LinkRef {
	return {
		id: linkId,
		linkDescriptor: {
			relationshipModel: RELATIONSHIP_MODEL,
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

function docAdded(docRef: string): Changelog.DocAdded {
	return { kind: "docAdded", docRef, document: { docRef }, documentModelName: "TestDoc" };
}

function stateWithChangelog(changes: Changelog.Change[]): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				dataHolders: [
					{ descriptor: { type: "changelog", feature: "relationship" }, data: { changes, checkpoints: [] } }
				]
			}
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.draftingDocs", () => {
	test("correlates a docAdded with its linkAdded, exposing the owning linkId", () => {
		const state = stateWithChangelog([docAdded("doc-1"), linkAdded("link-1", "src-1", "doc-1")]);

		const result = drafted(state);

		expect(result).toEqual([
			{ docRef: "doc-1", document: { docRef: "doc-1" }, documentModelName: "TestDoc", linkId: "link-1" }
		]);
	});

	test("excludes a docAdded doc with no matching linkAdded", () => {
		const state = stateWithChangelog([docAdded("doc-1")]);

		expect(drafted(state)).toEqual([]);
	});

	test("filters out links whose sourceDocRef does not match the requested source", () => {
		const state = stateWithChangelog([docAdded("doc-1"), linkAdded("link-1", "src-other", "doc-1")]);

		const result = drafted(state, "src-1");

		expect(result).toEqual([]);
	});

	test("returns entries ordered by lifecycle classification order, not changelog append order", () => {
		const state = stateWithChangelog([
			docAdded("doc-2"),
			docAdded("doc-1"),
			linkAdded("link-2", "src-1", "doc-2"),
			linkAdded("link-1", "src-1", "doc-1")
		]);

		const result = drafted(state);

		expect(result.map((entry) => entry.docRef)).toEqual(["doc-2", "doc-1"]);
	});
});
