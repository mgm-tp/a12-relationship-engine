// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { DocumentGraph } from "../../state.js";

import { linkByLinkDocRef } from "./linkByLinkDocRef.js";

const ACTIVITY_ID = "test-activity";

function makeLinkRef(): Relationship.LinkRef {
	return {
		id: "link-1",
		linkDescriptor: {
			relationshipModel: "TestRel",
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

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.link.linkByLinkDocRef", () => {
	test("returns undefined when no document graph is present", () => {
		const result = linkByLinkDocRef(ACTIVITY_ID, "link-doc-1")(stateWith());

		expect(result).toBeUndefined();
	});

	test("returns undefined when docRef does not match any link", () => {
		const documentGraph: DocumentGraph = {
			documents: { byDocRef: {} },
			links: { byId: { "link-1": { linkRef: makeLinkRef(), linkDocRef: "other-doc" } }, linkIdsByDocId: {} },
			changelogIndex: 0
		};

		const result = linkByLinkDocRef(ACTIVITY_ID, "link-doc-1")(stateWith(documentGraph));

		expect(result).toBeUndefined();
	});

	test("returns the bare linkRef when docRef matches a link's linkDocRef", () => {
		const documentGraph: DocumentGraph = {
			documents: { byDocRef: {} },
			links: { byId: { "link-1": { linkRef: makeLinkRef(), linkDocRef: "link-doc-1" } }, linkIdsByDocId: {} },
			changelogIndex: 0
		};

		const result = linkByLinkDocRef(ACTIVITY_ID, "link-doc-1")(stateWith(documentGraph));

		expect(result?.id).toBe("link-1");
	});
});
