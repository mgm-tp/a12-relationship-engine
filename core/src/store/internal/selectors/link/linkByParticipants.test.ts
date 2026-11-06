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

import type { DocumentGraph } from "../../state.js";

import { linkByParticipants } from "./linkByParticipants.js";
import type { FindLinkParams } from "./types.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "TestRel";
const SOURCE_ROLE = "source";
const TARGET_ROLE = "target";

const PARAMS: FindLinkParams = {
	relationshipName: RELATIONSHIP_MODEL,
	source: { role: SOURCE_ROLE, docRef: "src-1" },
	target: { role: TARGET_ROLE, docRef: "tgt-1" }
};

function makeLinkRef(sourceDocRef: string, targetDocRef: string): Relationship.LinkRef {
	return {
		id: "link-1",
		linkDescriptor: {
			relationshipModel: RELATIONSHIP_MODEL,
			entities: [
				{ role: SOURCE_ROLE, docRef: sourceDocRef },
				{ role: TARGET_ROLE, docRef: targetDocRef }
			]
		}
	};
}

function stateWith(documentGraph?: DocumentGraph): object {
	const dataHolders: object[] = [];

	if (documentGraph) {
		dataHolders.push({ descriptor: { type: "document_graph", feature: "relationship" }, data: documentGraph });
	}

	return { activities: { [ACTIVITY_ID]: { id: ACTIVITY_ID, dataHolders } } };
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.link.linkByParticipants", () => {
	test("returns undefined tuple when absent from the document graph", () => {
		const result = linkByParticipants(ACTIVITY_ID, PARAMS)(stateWith());

		expect(result).toEqual([undefined, undefined]);
	});

	test("finds link via documentGraph", () => {
		const documentGraph: DocumentGraph = {
			documents: {
				byDocRef: {
					"link-doc-1": {
						docRef: "link-doc-1",
						document: { foo: "bar" },
						documentModelName: "M",
						loadingState: "loaded"
					}
				}
			},
			links: {
				byId: { "link-1": { linkRef: makeLinkRef("src-1", "tgt-1"), linkDocRef: "link-doc-1" } },
				linkIdsByDocId: {}
			},
			changelogIndex: 0
		};
		const [linkRef, linkDocument] = linkByParticipants(ACTIVITY_ID, PARAMS)(stateWith(documentGraph));

		expect(linkRef?.id).toBe("link-1");
		expect(linkDocument).toEqual({ foo: "bar" });
	});

	test("normalizes entity order to the caller's source role", () => {
		const reversedLinkRef: Relationship.LinkRef = {
			id: "link-1",
			linkDescriptor: {
				relationshipModel: RELATIONSHIP_MODEL,
				entities: [
					{ role: TARGET_ROLE, docRef: "tgt-1" },
					{ role: SOURCE_ROLE, docRef: "src-1" }
				]
			}
		};
		const documentGraph: DocumentGraph = {
			documents: { byDocRef: {} },
			links: { byId: { "link-1": { linkRef: reversedLinkRef, linkDocRef: undefined } }, linkIdsByDocId: {} },
			changelogIndex: 0
		};
		const [linkRef] = linkByParticipants(ACTIVITY_ID, PARAMS)(stateWith(documentGraph));

		expect(linkRef?.linkDescriptor.entities[0]).toEqual({ role: SOURCE_ROLE, docRef: "src-1" });
	});
});
