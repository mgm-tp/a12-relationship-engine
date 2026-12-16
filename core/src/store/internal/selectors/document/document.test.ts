// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// Covers: DocumentSelectors.document

import { test, expect, describe } from "vitest";

import type { DocumentGraph } from "../../state.js";

import { document } from "./document.js";

const ACTIVITY_ID = "test-activity";

function stateWith(documentGraph?: DocumentGraph): object {
	const dataHolders: object[] = [];

	if (documentGraph) {
		dataHolders.push({ descriptor: { type: "document_graph", feature: "relationship" }, data: documentGraph });
	}

	return { activities: { [ACTIVITY_ID]: { id: ACTIVITY_ID, dataHolders } } };
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.document.document", () => {
	test("returns undefined when there is no document graph", () => {
		const result = document(ACTIVITY_ID, "doc-1")(stateWith());

		expect(result).toBeUndefined();
	});

	test("returns undefined when the docRef is not present in the document graph", () => {
		const documentGraph: DocumentGraph = {
			documents: { byDocRef: {} },
			links: { byId: {}, linkIdsByDocId: {} },
			changelogIndex: 0
		};

		const result = document(ACTIVITY_ID, "doc-1")(stateWith(documentGraph));

		expect(result).toBeUndefined();
	});

	test("returns the live document when it is loaded in the document graph", () => {
		const documentGraph: DocumentGraph = {
			documents: {
				byDocRef: {
					"doc-1": {
						docRef: "doc-1",
						document: { foo: "bar" },
						documentModelName: "M",
						loadingState: "loaded"
					}
				}
			},
			links: { byId: {}, linkIdsByDocId: {} },
			changelogIndex: 0
		};

		const result = document(ACTIVITY_ID, "doc-1")(stateWith(documentGraph));

		expect(result).toEqual({ foo: "bar" });
	});

	test("returns undefined when the document is present but not yet loaded", () => {
		const documentGraph: DocumentGraph = {
			documents: {
				byDocRef: {
					"doc-1": {
						docRef: "doc-1",
						loadingState: "loading"
					}
				}
			},
			links: { byId: {}, linkIdsByDocId: {} },
			changelogIndex: 0
		};

		const result = document(ACTIVITY_ID, "doc-1")(stateWith(documentGraph));

		expect(result).toBeUndefined();
	});
});
