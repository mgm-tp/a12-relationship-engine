// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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
