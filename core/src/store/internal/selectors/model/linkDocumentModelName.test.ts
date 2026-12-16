// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import { linkDocumentModelName } from "./linkDocumentModelName.js";

const RELATIONSHIP_MODEL_ID = "TestRelationship";
const LINK_DOCUMENT_MODEL = "LinkDocModel";

// Per the round's user-accepted-risk decision, the selector was reimplemented to resolve
// only from static model configuration; the previous loaded-node coverage (asserting the
// live Document Graph node's model name) is intentionally removed, not an accidental gap.
function stateWithRelationshipModels(relationshipModels: object[]): object {
	return {
		models: {
			applicationModel: {},
			modelGraph: { documentModels: [], composeDocumentModels: [], relationshipModels },
			models: {}
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.model.linkDocumentModelName", () => {
	test("resolves content.linkDocumentModel for a matching relationship model id", () => {
		const state = stateWithRelationshipModels([
			{ header: { id: RELATIONSHIP_MODEL_ID }, content: { linkDocumentModel: LINK_DOCUMENT_MODEL } }
		]);
		const result = linkDocumentModelName(RELATIONSHIP_MODEL_ID)(state);

		expect(result).toBe(LINK_DOCUMENT_MODEL);
	});

	test("returns undefined for an unknown relationship model id", () => {
		const state = stateWithRelationshipModels([
			{ header: { id: RELATIONSHIP_MODEL_ID }, content: { linkDocumentModel: LINK_DOCUMENT_MODEL } }
		]);
		const result = linkDocumentModelName("UnknownRelationship")(state);

		expect(result).toBeUndefined();
	});

	test("returns undefined when linkDocumentModel is null", () => {
		const state = stateWithRelationshipModels([
			{ header: { id: RELATIONSHIP_MODEL_ID }, content: { linkDocumentModel: null } }
		]);
		const result = linkDocumentModelName(RELATIONSHIP_MODEL_ID)(state);

		expect(result).toBeUndefined();
	});

	test("returns undefined when linkDocumentModel is absent", () => {
		const state = stateWithRelationshipModels([{ header: { id: RELATIONSHIP_MODEL_ID }, content: {} }]);
		const result = linkDocumentModelName(RELATIONSHIP_MODEL_ID)(state);

		expect(result).toBeUndefined();
	});

	test("returns undefined for an empty relationshipModels collection", () => {
		const state = stateWithRelationshipModels([]);
		const result = linkDocumentModelName(RELATIONSHIP_MODEL_ID)(state);

		expect(result).toBeUndefined();
	});
});
