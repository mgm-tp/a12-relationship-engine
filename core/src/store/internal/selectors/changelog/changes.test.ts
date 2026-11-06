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

// Covers: ChangelogSelectors.changes

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { Changelog } from "../../state.js";

import { changes } from "./changes.js";

const ACTIVITY_ID = "test-activity";

const LINK_REF: Relationship.LinkRef = {
	id: "link-1",
	linkDescriptor: {
		relationshipModel: "TestRel",
		entities: [
			{ role: "source", docRef: "src-1" },
			{ role: "target", docRef: "tgt-1" }
		]
	}
};

const linkAdded: Changelog.LinkAdded = { kind: "linkAdded", linkId: "link-1", linkRef: LINK_REF };
const cdmRootComputed: Changelog.CdmRootComputed = {
	kind: "cdmRootComputed",
	document: { foo: "bar" },
	documentModelName: "M"
};
const subDocumentGraphAdded: Changelog.SubDocumentGraphAdded = {
	kind: "subDocumentGraphAdded",
	relationshipModelName: "TestRel",
	documents: {},
	links: []
};

function stateWithChangelog(entries: Changelog.Change[]): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				dataHolders: [
					{
						descriptor: { type: "changelog", feature: "relationship" },
						data: { changes: entries, checkpoints: [] }
					}
				]
			}
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.changes", () => {
	test("returns an empty array when there is no changelog", () => {
		const state = { activities: { [ACTIVITY_ID]: { id: ACTIVITY_ID, dataHolders: [] } } };

		expect(changes(ACTIVITY_ID)(state)).toEqual([]);
	});

	test("passes through safe change kinds unchanged", () => {
		const state = stateWithChangelog([linkAdded]);

		expect(changes(ACTIVITY_ID)(state)).toEqual([linkAdded]);
	});

	test("excludes cdmRootComputed and subDocumentGraphAdded entries", () => {
		const state = stateWithChangelog([cdmRootComputed, linkAdded, subDocumentGraphAdded]);

		const result = changes(ACTIVITY_ID)(state);

		expect(result).toEqual([linkAdded]);
		expect(result.some((change) => change.kind === "cdmRootComputed")).toBe(false);
		expect(result.some((change) => change.kind === "subDocumentGraphAdded")).toBe(false);
	});
});
