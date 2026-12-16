// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { RelationshipEngineDataHolder } from "../../../../store/index.js";

import { alreadyLinkedDocRefs } from "./alreadyLinkedDocRefs.js";

type DocumentGraph = RelationshipEngineDataHolder.DocumentGraphDataHolder["data"];

const RELATIONSHIP_MODEL = "SiblingRepeatRel";
const SOURCE_ROLE = "source";
const TARGET_ROLE = "target";

function makeSiblingRepeatDocumentGraph(resolvedRepeatSourceDocRef: string, sharedTargetDocRef: string): DocumentGraph {
	return {
		documents: { byDocRef: {} },
		links: {
			byId: {
				"link-repeat-0": {
					linkRef: {
						id: "link-repeat-0",
						linkDescriptor: {
							relationshipModel: RELATIONSHIP_MODEL,
							entities: [
								{ role: SOURCE_ROLE, docRef: resolvedRepeatSourceDocRef },
								{ role: TARGET_ROLE, docRef: sharedTargetDocRef }
							]
						}
					}
				}
			},
			linkIdsByDocId: {}
		},
		changelogIndex: 0
	};
}

describe("com.mgmtp.a12.relationshipengine-core.view.components.dualPane.alreadyLinkedDocRefs.siblingRepeat", () => {
	test("unresolved sibling DualPane does not inherit a resolved sibling's already-linked targets", () => {
		const documentGraph = makeSiblingRepeatDocumentGraph("repeat-0-source", "tgt-shared");

		const resolvedPaneResult = alreadyLinkedDocRefs(
			documentGraph,
			RELATIONSHIP_MODEL,
			TARGET_ROLE,
			"repeat-0-source",
			SOURCE_ROLE
		);
		const unresolvedPaneResult = alreadyLinkedDocRefs(
			documentGraph,
			RELATIONSHIP_MODEL,
			TARGET_ROLE,
			undefined,
			SOURCE_ROLE
		);

		expect(resolvedPaneResult).toEqual(new Set(["tgt-shared"]));
		expect(unresolvedPaneResult).toEqual(new Set());
	});
});
