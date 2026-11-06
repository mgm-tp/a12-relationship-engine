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

import { lifecycleStatesByDoc, lifecycleStatesByLink } from "./lifecycle.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "TestRel";
const SOURCE_ROLE = "source";
const TARGET_ROLE = "target";
const SOURCE_A = "src-A";
const SOURCE_B = "src-B";
const SHARED_TARGET = "tgt-shared";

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

const statesByDoc = (state: object, sourceDocRef?: string) =>
	lifecycleStatesByDoc(ACTIVITY_ID, sourceDocRef, RELATIONSHIP_MODEL, TARGET_ROLE)(state);

const statesByLink = (state: object, sourceDocRef?: string) =>
	lifecycleStatesByLink(ACTIVITY_ID, sourceDocRef, RELATIONSHIP_MODEL, TARGET_ROLE)(state);

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.lifecycle.siblingSources", () => {
	test("lifecycleStatesByDoc: sibling A's LinkAdded to a shared target is not visible under sibling B's source", () => {
		const state = stateWithChangelog([linkAdded("link-A", SOURCE_A, SHARED_TARGET)]);

		expect(statesByDoc(state, SOURCE_A).added).toEqual([SHARED_TARGET]);
		expect(statesByDoc(state, SOURCE_B).added).toEqual([]);
		expect(statesByDoc(state).added).toEqual([SHARED_TARGET]);
	});

	test("lifecycleStatesByDoc: sibling A's LinkDeleted to a shared target is not visible under sibling B's source", () => {
		const state = stateWithChangelog([linkDeleted("link-A", SOURCE_A, SHARED_TARGET)]);

		expect(statesByDoc(state, SOURCE_A).removed).toEqual([SHARED_TARGET]);
		expect(statesByDoc(state, SOURCE_B).removed).toEqual([]);
		expect(statesByDoc(state).removed).toEqual([SHARED_TARGET]);
	});

	test("lifecycleStatesByLink: sibling A's link is not visible under sibling B's source", () => {
		const state = stateWithChangelog([linkAdded("link-A", SOURCE_A, SHARED_TARGET)]);

		expect(statesByLink(state, SOURCE_A).added).toEqual(["link-A"]);
		expect(statesByLink(state, SOURCE_B).added).toEqual([]);
	});
});
