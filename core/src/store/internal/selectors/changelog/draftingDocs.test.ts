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
