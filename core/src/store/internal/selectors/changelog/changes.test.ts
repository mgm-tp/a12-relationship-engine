// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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
