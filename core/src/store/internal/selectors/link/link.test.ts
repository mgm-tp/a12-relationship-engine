// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { DocumentGraph } from "../../state.js";

import { link } from "./link.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "TestRel";

function makeLinkRef(linkId: string): Relationship.LinkRef {
	return {
		id: linkId,
		linkDescriptor: {
			relationshipModel: RELATIONSHIP_MODEL,
			entities: [
				{ role: "source", docRef: "src-1" },
				{ role: "target", docRef: "tgt-1" }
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

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.link.link", () => {
	test("returns undefined tuple when linkId is absent from the document graph", () => {
		const result = link(ACTIVITY_ID, "missing-link")(stateWith());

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
				byId: { "link-1": { linkRef: makeLinkRef("link-1"), linkDocRef: "link-doc-1" } },
				linkIdsByDocId: {}
			},
			changelogIndex: 0
		};
		const [linkRef, linkDocument] = link(ACTIVITY_ID, "link-1")(stateWith(documentGraph));

		expect(linkRef?.id).toBe("link-1");
		expect(linkDocument).toEqual({ foo: "bar" });
	});
});
