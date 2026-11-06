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
