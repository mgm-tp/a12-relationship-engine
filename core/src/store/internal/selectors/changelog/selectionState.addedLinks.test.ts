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

import type { Changelog } from "../../state.js";

import { addedLinks } from "./selectionState.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "TestRel";
const SOURCE_ROLE = "source";
const TARGET_ROLE = "target";

function makeLinkRef(
	linkId: string,
	sourceDocRef: string,
	targetDocRef: string,
	opts: { targetRole?: string } = {}
): Relationship.LinkRef {
	return {
		id: linkId,
		linkDescriptor: {
			relationshipModel: RELATIONSHIP_MODEL,
			entities: [
				{ role: SOURCE_ROLE, docRef: sourceDocRef },
				{ role: opts.targetRole ?? TARGET_ROLE, docRef: targetDocRef }
			]
		}
	};
}

function linkAdded(
	linkId: string,
	sourceDocRef: string,
	targetDocRef: string,
	opts: { targetRole?: string } = {}
): Changelog.LinkAdded {
	return { kind: "linkAdded", linkId, linkRef: makeLinkRef(linkId, sourceDocRef, targetDocRef, opts) };
}

function linkDeleted(linkId: string, sourceDocRef: string, targetDocRef: string): Changelog.LinkDeleted {
	return { kind: "linkDeleted", linkId, linkRef: makeLinkRef(linkId, sourceDocRef, targetDocRef) };
}

function stateWithChangelog(changes: Changelog.Change[]): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				dataHolders: [
					{
						descriptor: { type: "changelog", feature: "relationship" },
						data: { changes, checkpoints: [] }
					}
				]
			}
		}
	};
}

const netAdded = (state: object, sourceDocRef?: string) =>
	addedLinks(ACTIVITY_ID, sourceDocRef, RELATIONSHIP_MODEL, TARGET_ROLE)(state);

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.selectionState.addedLinks", () => {
	test("omitted sourceDocRef preserves current activity-wide behavior", () => {
		const state = stateWithChangelog([linkAdded("link-1", "src-1", "tgt-1"), linkAdded("link-2", "src-2", "tgt-2")]);
		const result = netAdded(state);

		expect(result.map((r) => r.linkId)).toEqual(["link-1", "link-2"]);
	});

	test("omitted sourceDocRef still excludes a link whose target role differs", () => {
		const state = stateWithChangelog([linkAdded("link-1", "src-1", "tgt-1", { targetRole: "otherRole" })]);
		const result = netAdded(state);

		expect(result).toEqual([]);
	});

	test("matching sourceDocRef counts only that source's links", () => {
		const state = stateWithChangelog([linkAdded("link-1", "src-1", "tgt-1"), linkAdded("link-2", "src-2", "tgt-2")]);
		const result = netAdded(state, "src-1");

		expect(result.map((r) => r.linkId)).toEqual(["link-1"]);
	});

	test("non-matching sourceDocRef excludes other sources' links", () => {
		const state = stateWithChangelog([linkAdded("link-1", "src-1", "tgt-1")]);
		const result = netAdded(state, "src-2");

		expect(result).toEqual([]);
	});

	test("net-adds a link then removes it when a matching-source deletion follows", () => {
		const state = stateWithChangelog([linkAdded("link-1", "src-1", "tgt-1"), linkDeleted("link-1", "src-1", "tgt-1")]);
		const result = netAdded(state, "src-1");

		expect(result).toEqual([]);
	});

	test("returns empty when changelog is absent", () => {
		const state = { activities: { [ACTIVITY_ID]: { id: ACTIVITY_ID, dataHolders: [] } } };
		const result = netAdded(state);

		expect(result).toEqual([]);
	});

	test("sibling-source shared-target: added under A is returned for A, excluded for B", () => {
		const state = stateWithChangelog([linkAdded("link-1", "src-A", "tgt-shared")]);

		expect(netAdded(state, "src-A").map((r) => r.linkId)).toEqual(["link-1"]);
		expect(netAdded(state, "src-B")).toEqual([]);
	});

	test("role-mismatch-with-matching-source: excludes a link whose source matches but target role differs", () => {
		const state = stateWithChangelog([linkAdded("link-1", "src-1", "tgt-1", { targetRole: "otherRole" })]);
		const result = netAdded(state, "src-1");

		expect(result).toEqual([]);
	});
});
