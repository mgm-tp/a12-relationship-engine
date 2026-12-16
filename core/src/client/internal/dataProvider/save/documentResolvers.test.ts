// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import { resolveSavedRootDocRef } from "./documentResolvers.js";
import type { DocRefPlaceholders } from "./types.js";

const ROOT_DOC_REF = "RootModel/1";
const ROOT_REQUEST_ID = "addRootModel1";
const SAVED_ROOT_DOC_REF = "RootModel/42";
const CHILD_DOC_REF = "ChildModel/1";
const CHILD_REQUEST_ID = "addChildModel1";
const SAVED_CHILD_DOC_REF = "ChildModel/17";

function addResponse(id: string, docRef: string): unknown {
	return { jsonrpc: "2.0", id, result: { docRef } };
}

describe("resolveSavedRootDocRef", () => {
	test("returns the server docRef when the root document was added", () => {
		const docRefPlaceholders: DocRefPlaceholders = { [ROOT_DOC_REF]: ROOT_REQUEST_ID };
		const responses = [addResponse(ROOT_REQUEST_ID, SAVED_ROOT_DOC_REF)];

		expect(resolveSavedRootDocRef(docRefPlaceholders, responses, ROOT_DOC_REF)).toBe(SAVED_ROOT_DOC_REF);
	});

	test("returns undefined when only a link's document was added and the root already exists", () => {
		const docRefPlaceholders: DocRefPlaceholders = { [CHILD_DOC_REF]: CHILD_REQUEST_ID };
		const responses = [addResponse(CHILD_REQUEST_ID, SAVED_CHILD_DOC_REF)];

		expect(resolveSavedRootDocRef(docRefPlaceholders, responses, ROOT_DOC_REF)).toBeUndefined();
	});

	test("returns undefined when a CDM child document was added and the root already exists", () => {
		const docRefPlaceholders: DocRefPlaceholders = { [CHILD_DOC_REF]: CHILD_REQUEST_ID };
		const responses = [
			addResponse(CHILD_REQUEST_ID, SAVED_CHILD_DOC_REF),
			{ jsonrpc: "2.0", id: `modify_${ROOT_DOC_REF}`, result: {} }
		];

		expect(resolveSavedRootDocRef(docRefPlaceholders, responses, ROOT_DOC_REF)).toBeUndefined();
	});

	test("returns undefined when the root document was modified, not added", () => {
		const docRefPlaceholders: DocRefPlaceholders = {};
		const responses = [{ jsonrpc: "2.0", id: `modify_${ROOT_DOC_REF}`, result: {} }];

		expect(resolveSavedRootDocRef(docRefPlaceholders, responses, ROOT_DOC_REF)).toBeUndefined();
	});

	test("returns undefined when the matched response fails the AddDocumentJsonRpc2Response guard", () => {
		const docRefPlaceholders: DocRefPlaceholders = { [ROOT_DOC_REF]: ROOT_REQUEST_ID };
		const responses = [{ jsonrpc: "2.0", id: ROOT_REQUEST_ID, error: { message: "failed" } }];

		expect(resolveSavedRootDocRef(docRefPlaceholders, responses, ROOT_DOC_REF)).toBeUndefined();
	});

	test("returns undefined when a link is added with no document requests at all", () => {
		// Link documents are embedded in the addLink request, never a document request — this is the actual bug shape.
		const docRefPlaceholders: DocRefPlaceholders = {};
		const responses = [addResponse("addLinkDoc1", "LinkDoc/1")];

		expect(resolveSavedRootDocRef(docRefPlaceholders, responses, ROOT_DOC_REF)).toBeUndefined();
	});

	test("returns undefined when the root docRef is unknown (activity descriptor has no instance)", () => {
		const docRefPlaceholders: DocRefPlaceholders = { [ROOT_DOC_REF]: ROOT_REQUEST_ID };
		const responses = [addResponse(ROOT_REQUEST_ID, SAVED_ROOT_DOC_REF)];

		expect(resolveSavedRootDocRef(docRefPlaceholders, responses, undefined)).toBeUndefined();
	});
});
