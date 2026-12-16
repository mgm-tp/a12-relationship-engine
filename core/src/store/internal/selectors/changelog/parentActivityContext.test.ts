// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// Covers: ChangelogSelectors.parentActivityContext

import { test, expect, describe } from "vitest";

import type { Changelog, DocumentGraph } from "../../state.js";

import { parentActivityContext } from "./parentActivityContext.js";

const PARENT_ACTIVITY_ID = "parent-activity";
const CHILD_ACTIVITY_ID = "child-activity";

const PARENT_CHANGELOG: Changelog = { changes: [], checkpoints: [] };
const PARENT_DOCUMENT_GRAPH: DocumentGraph = {
	documents: { byDocRef: {} },
	links: { byId: {}, linkIdsByDocId: {} },
	changelogIndex: 0
};

function stateWithParentActivity(options: {
	hasChangelog: boolean;
	hasDocumentGraph?: boolean;
	rootDocRef?: string;
	initiatingActivityId?: string;
	thumbnails?: Record<string, string>;
}): object {
	const parentDescriptor = { type: "selected", feature: "relationship", instance: options.rootDocRef };
	const parentDataHolders: object[] = [];

	if (options.hasChangelog) {
		parentDataHolders.push({ descriptor: { type: "changelog", feature: "relationship" }, data: PARENT_CHANGELOG });
	}

	if (options.hasDocumentGraph) {
		parentDataHolders.push({
			descriptor: { type: "document_graph", feature: "relationship" },
			data: PARENT_DOCUMENT_GRAPH
		});
	}

	if (options.thumbnails) {
		parentDataHolders.push({ descriptor: parentDescriptor, slices: { thumbnails: options.thumbnails } });
	}

	return {
		activities: {
			[PARENT_ACTIVITY_ID]: {
				id: PARENT_ACTIVITY_ID,
				descriptor: parentDescriptor,
				dataHolders: parentDataHolders
			},
			[CHILD_ACTIVITY_ID]: {
				id: CHILD_ACTIVITY_ID,
				initiatingActivityId: options.initiatingActivityId,
				dataHolders: []
			}
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.parentActivityContext", () => {
	test("resolves the immediate parent activity's changelog, document graph, and root doc ref", () => {
		const state = stateWithParentActivity({
			hasChangelog: true,
			hasDocumentGraph: true,
			rootDocRef: "root-doc-1",
			initiatingActivityId: PARENT_ACTIVITY_ID
		});

		const result = parentActivityContext(CHILD_ACTIVITY_ID)(state);

		expect(result).toEqual({
			changelog: PARENT_CHANGELOG,
			documentGraph: PARENT_DOCUMENT_GRAPH,
			rootDocRef: "root-doc-1"
		});
	});

	test("returns undefined when the activity has no RE ancestor", () => {
		const state = stateWithParentActivity({ hasChangelog: true, initiatingActivityId: undefined });

		expect(parentActivityContext(CHILD_ACTIVITY_ID)(state)).toBeUndefined();
	});

	test("returns undefined when the parent activity has no changelog", () => {
		const state = stateWithParentActivity({ hasChangelog: false, initiatingActivityId: PARENT_ACTIVITY_ID });

		expect(parentActivityContext(CHILD_ACTIVITY_ID)(state)).toBeUndefined();
	});

	test("includes the parent's already-resolved thumbnail URLs when present", () => {
		const state = stateWithParentActivity({
			hasChangelog: true,
			initiatingActivityId: PARENT_ACTIVITY_ID,
			thumbnails: { "attachment-1": "https://example.test/attachment-1" }
		});

		const result = parentActivityContext(CHILD_ACTIVITY_ID)(state);

		expect(result?.thumbnails).toEqual({ "attachment-1": "https://example.test/attachment-1" });
	});
});
