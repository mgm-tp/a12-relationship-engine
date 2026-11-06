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

const RELATIONSHIP_MODEL = "TestRel";
const SOURCE_ROLE = "source";
const TARGET_ROLE = "target";

function makeDocumentGraph(
	links: ReadonlyArray<{ id: string; sourceDocRef: string; targetDocRef: string; targetRole?: string }>
): DocumentGraph {
	const byId: DocumentGraph["links"]["byId"] = {};

	for (const { id, sourceDocRef, targetDocRef, targetRole } of links) {
		byId[id] = {
			linkRef: {
				id,
				linkDescriptor: {
					relationshipModel: RELATIONSHIP_MODEL,
					entities: [
						{ role: SOURCE_ROLE, docRef: sourceDocRef },
						{ role: targetRole ?? TARGET_ROLE, docRef: targetDocRef }
					]
				}
			}
		};
	}

	return { documents: { byDocRef: {} }, links: { byId, linkIdsByDocId: {} }, changelogIndex: 0 };
}

describe("com.mgmtp.a12.relationshipengine-core.view.components.dualPane.alreadyLinkedDocRefs", () => {
	test("resolved source: counts only that source's link to a shared target, excluding a sibling's", () => {
		const documentGraph = makeDocumentGraph([
			{ id: "link-A", sourceDocRef: "src-A", targetDocRef: "tgt-shared" },
			{ id: "link-B", sourceDocRef: "src-B", targetDocRef: "tgt-only-B" }
		]);

		const result = alreadyLinkedDocRefs(documentGraph, RELATIONSHIP_MODEL, TARGET_ROLE, "src-A", SOURCE_ROLE);

		expect(result).toEqual(new Set(["tgt-shared"]));
	});

	test("unresolved source: fails safe with an empty set rather than widening activity-wide", () => {
		const documentGraph = makeDocumentGraph([
			{ id: "link-A", sourceDocRef: "src-A", targetDocRef: "tgt-A" },
			{ id: "link-B", sourceDocRef: "src-B", targetDocRef: "tgt-B" }
		]);

		const result = alreadyLinkedDocRefs(documentGraph, RELATIONSHIP_MODEL, TARGET_ROLE, undefined, SOURCE_ROLE);

		expect(result).toEqual(new Set());
	});

	test("role filter is still honored when a source is resolved", () => {
		const documentGraph = makeDocumentGraph([
			{ id: "link-A", sourceDocRef: "src-A", targetDocRef: "tgt-A", targetRole: "otherRole" }
		]);

		const result = alreadyLinkedDocRefs(documentGraph, RELATIONSHIP_MODEL, TARGET_ROLE, "src-A", SOURCE_ROLE);

		expect(result).toEqual(new Set());
	});

	test("relationship model mismatch excludes the link regardless of source", () => {
		const documentGraph: DocumentGraph = {
			documents: { byDocRef: {} },
			links: {
				byId: {
					"link-other": {
						linkRef: {
							id: "link-other",
							linkDescriptor: {
								relationshipModel: "OtherRel",
								entities: [
									{ role: SOURCE_ROLE, docRef: "src-A" },
									{ role: TARGET_ROLE, docRef: "tgt-A" }
								]
							}
						}
					}
				},
				linkIdsByDocId: {}
			},
			changelogIndex: 0
		};

		expect(alreadyLinkedDocRefs(documentGraph, RELATIONSHIP_MODEL, TARGET_ROLE, "src-A", SOURCE_ROLE)).toEqual(
			new Set()
		);
	});
});
