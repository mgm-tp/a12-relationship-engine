// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// Covers: ChangelogSelectors.changelog

import { test, expect, describe } from "vitest";

import type { Changelog } from "../../state.js";

import { changelog } from "./changelog.js";

const ACTIVITY_ID = "test-activity";

function stateWithActivity(dataHolders: object[]): object {
	return { activities: { [ACTIVITY_ID]: { id: ACTIVITY_ID, dataHolders } } };
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.changelog", () => {
	test("returns the changelog data holder payload when present", () => {
		const changelogData: Changelog = { changes: [], checkpoints: [] };
		const state = stateWithActivity([
			{ descriptor: { type: "changelog", feature: "relationship" }, data: changelogData }
		]);

		const result = changelog(ACTIVITY_ID)(state);

		expect(result).toBe(changelogData);
	});

	test("returns undefined when the activity has no changelog data holder", () => {
		const state = stateWithActivity([{ descriptor: { type: "document_graph", feature: "relationship" }, data: {} }]);

		expect(changelog(ACTIVITY_ID)(state)).toBeUndefined();
	});
});
