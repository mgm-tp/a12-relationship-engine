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

// Covers: ChangelogSelectors.draftingLinks — linkAdded target-document-snapshot filtering.

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { Changelog } from "../../state.js";

import { draftingLinks } from "./drafting.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "TestRel";
const SOURCE_ROLE = "source";
const TARGET_ROLE = "target";

const drafted = (state: object) => draftingLinks(ACTIVITY_ID, undefined, RELATIONSHIP_MODEL, TARGET_ROLE)(state);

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

function linkAddedWithSnapshot(linkId: string, sourceDocRef: string, targetDocRef: string): Changelog.LinkAdded {
	return {
		kind: "linkAdded",
		linkId,
		linkRef: makeLinkRef(linkId, sourceDocRef, targetDocRef),
		targetDocument: { docRef: targetDocRef },
		targetDocumentModelName: "TargetDoc"
	};
}

function linkAddedWithoutSnapshot(linkId: string, sourceDocRef: string, targetDocRef: string): Changelog.LinkAdded {
	return { kind: "linkAdded", linkId, linkRef: makeLinkRef(linkId, sourceDocRef, targetDocRef) };
}

function linkDeleted(linkId: string, sourceDocRef: string, targetDocRef: string): Changelog.LinkDeleted {
	return { kind: "linkDeleted", linkId, linkRef: makeLinkRef(linkId, sourceDocRef, targetDocRef) };
}

function docAdded(docRef: string): Changelog.DocAdded {
	return { kind: "docAdded", docRef, document: {}, documentModelName: "TestDoc" };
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
		},
		models: { applicationModel: {}, models: {} }
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.draftingLinks", () => {
	test("returns a linkAdded entry carrying a target document snapshot", () => {
		const state = stateWithChangelog([linkAddedWithSnapshot("link-1", "src-1", "doc-1")]);

		const result = drafted(state);

		expect(result).toEqual([
			{
				linkId: "link-1",
				targetDocRef: "doc-1",
				targetDocument: { docRef: "doc-1" },
				targetDocumentModelName: "TargetDoc"
			}
		]);
	});

	test("excludes linkAdded entries with no target document snapshot", () => {
		const state = stateWithChangelog([linkAddedWithoutSnapshot("link-1", "src-1", "doc-1")]);

		expect(drafted(state)).toEqual([]);
	});

	test("excludes entries whose link was deleted later in the changelog", () => {
		const state = stateWithChangelog([
			linkAddedWithSnapshot("link-1", "src-1", "doc-1"),
			linkDeleted("link-1", "src-1", "doc-1")
		]);

		expect(drafted(state)).toEqual([]);
	});

	test("excludes targets already covered by their own docAdded entry", () => {
		const state = stateWithChangelog([docAdded("doc-1"), linkAddedWithSnapshot("link-1", "src-1", "doc-1")]);

		expect(drafted(state)).toEqual([]);
	});
});
