// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import { toDraftingDocument, toDraftingLink } from "./draftingEntry.js";

describe("com.mgmtp.a12.relationshipengine-core.view.internal.components.overviewEngine.draftingRows.draftingEntry", () => {
	test("a drafting document keeps its row object while its document is unchanged", () => {
		const document = { name: "New person" };
		const entry = { docRef: "draft-1", document, documentModelName: "Person", linkId: "link-1" };

		const first = toDraftingDocument(entry);

		expect(toDraftingDocument({ ...entry })).toBe(first);
		expect(toDraftingDocument({ ...entry, document: { name: "Edited" } })).not.toBe(first);
		expect(first).toMatchObject({ id: "draft-1", modelId: "Person", linkId: "link-1", name: "New person" });
	});

	test("a drafting link keeps its row object, and two links to the same target get their own rows", () => {
		const targetDocument = { name: "Target" };
		const entry = { linkId: "link-1", targetDocRef: "doc-1", targetDocument, targetDocumentModelName: "Person" };

		const first = toDraftingLink(entry);
		const second = toDraftingLink({ ...entry, linkId: "link-2" });

		expect(toDraftingLink({ ...entry })).toBe(first);
		expect(second).not.toBe(first);
		expect(first.linkId).toBe("link-1");
		expect(second.linkId).toBe("link-2");
		expect(toDraftingLink({ ...entry, linkId: "link-2" })).toBe(second);
	});

	test("a drafting document and a drafting link with the same document object get their own rows", () => {
		const document = { name: "Shared" };

		const asDocument = toDraftingDocument({ docRef: "doc-1", document, documentModelName: "Person", linkId: "link-1" });
		const asLink = toDraftingLink({
			linkId: "link-1",
			targetDocRef: "doc-1",
			targetDocument: document,
			targetDocumentModelName: "Person"
		});

		expect(asLink).not.toBe(asDocument);
		expect(asLink["__meta"]).toMatchObject({ __draftingLink: true });
	});
});
