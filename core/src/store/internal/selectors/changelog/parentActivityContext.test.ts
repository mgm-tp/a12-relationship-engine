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
}): object {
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

	return {
		activities: {
			[PARENT_ACTIVITY_ID]: {
				id: PARENT_ACTIVITY_ID,
				descriptor: { type: "selected", feature: "relationship", instance: options.rootDocRef },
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
});
