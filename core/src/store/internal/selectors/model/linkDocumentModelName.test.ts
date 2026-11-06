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
