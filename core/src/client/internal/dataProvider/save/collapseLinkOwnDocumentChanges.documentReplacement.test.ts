// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, expect, test } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { Changelog, DocumentGraph } from "../../../../store/index.js";

import { buildDraftingLinkDocRefIndex, collapseLinkOwnDocumentChanges } from "./collapseLinkOwnDocumentChanges.js";

const LINK_ID = "link-1";
const LINK_DOC_REF = "LinkDocModel_NEW_7";
const ENTITIES: Relationship.LinkEntitySpec[] = [
	{ role: "source", docRef: "Category-document/1" },
	{ role: "target", docRef: "Category-document_NEW_5" }
];

function buildGraphWithLink(linkDocRef: string | undefined, linkId = LINK_ID): DocumentGraph {
	return {
		documents: { byDocRef: {} },
		links: {
			byId: {
				[linkId]: {
					linkRef: { id: linkId, linkDescriptor: { relationshipModel: "RM", entities: ENTITIES } },
					linkDocRef
				}
			},
			linkIdsByDocId: {}
		},
		changelogIndex: 0
	};
}

function buildDocReplacementChanged(docRef: string, document: object): Changelog.DocChanged.DocumentReplacement {
	return { kind: "docChanged", docRef, documentModelName: "LinkDocModel", document };
}

function buildLinkDocReplacementChanged(
	document: object,
	linkId = LINK_ID
): Changelog.LinkDocChanged.DocumentReplacement {
	return {
		kind: "linkDocChanged",
		linkId,
		linkRef: { id: linkId, linkDescriptor: { relationshipModel: "RM", entities: ENTITIES } },
		documentModelName: "LinkDocModel",
		linkDocument: document
	};
}

describe("collapseLinkOwnDocumentChanges — DocumentReplacement", () => {
	test("retracts a stray DocumentReplacement docChanged that duplicates an existing equivalent linkDocChanged", () => {
		const childDocumentGraph = buildGraphWithLink(LINK_DOC_REF);
		const document = { position: "A" };
		const existingLinkDocReplacement = buildLinkDocReplacementChanged(document);
		const result = collapseLinkOwnDocumentChanges({
			changes: [buildDocReplacementChanged(LINK_DOC_REF, { position: "A" }), existingLinkDocReplacement],
			draftingLinkDocRefIndex: buildDraftingLinkDocRefIndex(childDocumentGraph, undefined)
		});

		expect(result).toEqual([existingLinkDocReplacement]);
	});

	test("does not drop a stray DocumentReplacement docChanged whose content differs from the existing linkDocChanged", () => {
		const childDocumentGraph = buildGraphWithLink(LINK_DOC_REF);
		const existingLinkDocReplacement = buildLinkDocReplacementChanged({ position: "A" });
		const differentStrayChange = buildDocReplacementChanged(LINK_DOC_REF, { position: "B" });
		const result = collapseLinkOwnDocumentChanges({
			changes: [differentStrayChange, existingLinkDocReplacement],
			draftingLinkDocRefIndex: buildDraftingLinkDocRefIndex(childDocumentGraph, undefined)
		});

		expect(result).toEqual([buildLinkDocReplacementChanged({ position: "B" }), existingLinkDocReplacement]);
	});
});
