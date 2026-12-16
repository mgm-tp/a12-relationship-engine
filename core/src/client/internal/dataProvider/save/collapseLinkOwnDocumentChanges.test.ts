// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, expect, test } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { EntityInstancePath } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import type { Changelog, DocumentGraph } from "../../../../store/index.js";

import { buildDraftingLinkDocRefIndex, collapseLinkOwnDocumentChanges } from "./collapseLinkOwnDocumentChanges.js";

const LINK_ID = "link-1";
const LINK_DOC_REF = "LinkDocModel_NEW_7";
const ENTITY_DOC_REF = "Category-document_NEW_5";
const ENTITIES: Relationship.LinkEntitySpec[] = [
	{ role: "source", docRef: "Category-document/1" },
	{ role: "target", docRef: ENTITY_DOC_REF }
];

function pathOf(elementName: string): EntityInstancePath {
	return [{ elementName, index: 0 }];
}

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

function buildDocChanged(docRef: string, path: EntityInstancePath, value = "edited"): Changelog.DocChanged.FieldPatch {
	return { kind: "docChanged", docRef, documentModelName: "LinkDocModel", path, value };
}

function buildLinkDocChanged(
	path: EntityInstancePath,
	linkId = LINK_ID,
	value = "edited"
): Changelog.LinkDocChanged.FieldPatch {
	return {
		kind: "linkDocChanged",
		linkId,
		linkRef: { id: linkId, linkDescriptor: { relationshipModel: "RM", entities: ENTITIES } },
		documentModelName: "LinkDocModel",
		path,
		value
	};
}

describe("collapseLinkOwnDocumentChanges", () => {
	test("retracts a stray docChanged whose docRef matches a link's linkDocRef once an equivalent linkDocChanged exists", () => {
		const childDocumentGraph = buildGraphWithLink(LINK_DOC_REF);
		const existingLinkDocChanged = buildLinkDocChanged(pathOf("Position"));
		const result = collapseLinkOwnDocumentChanges({
			changes: [buildDocChanged(LINK_DOC_REF, pathOf("Position")), existingLinkDocChanged],
			draftingLinkDocRefIndex: buildDraftingLinkDocRefIndex(childDocumentGraph, undefined)
		});

		expect(result).toEqual([existingLinkDocChanged]);
	});

	test("an End-Date-shaped second field on the same link also collapses, proving the fix keys on docRef not field name", () => {
		const childDocumentGraph = buildGraphWithLink(LINK_DOC_REF);
		const existingPositionChange = buildLinkDocChanged(pathOf("Position"));
		const existingEndDateChange = buildLinkDocChanged(pathOf("EndDate"));
		const result = collapseLinkOwnDocumentChanges({
			changes: [
				buildDocChanged(LINK_DOC_REF, pathOf("Position")),
				buildDocChanged(LINK_DOC_REF, pathOf("EndDate")),
				existingPositionChange,
				existingEndDateChange
			],
			draftingLinkDocRefIndex: buildDraftingLinkDocRefIndex(childDocumentGraph, undefined)
		});

		expect(result).toEqual([existingPositionChange, existingEndDateChange]);
	});

	test("does not drop a stray FieldPatch docChanged whose value differs from the existing linkDocChanged on the same path", () => {
		const childDocumentGraph = buildGraphWithLink(LINK_DOC_REF);
		const existingLinkDocChanged = buildLinkDocChanged(pathOf("Position"), LINK_ID, "A");
		const differentStrayChange = buildDocChanged(LINK_DOC_REF, pathOf("Position"), "B");
		const result = collapseLinkOwnDocumentChanges({
			changes: [differentStrayChange, existingLinkDocChanged],
			draftingLinkDocRefIndex: buildDraftingLinkDocRefIndex(childDocumentGraph, undefined)
		});

		expect(result).toEqual([buildLinkDocChanged(pathOf("Position"), LINK_ID, "B"), existingLinkDocChanged]);
	});

	test("folds the stray docChanged into a new linkDocChanged when no equivalent entry exists yet", () => {
		const childDocumentGraph = buildGraphWithLink(LINK_DOC_REF);
		const strayDocChanged = buildDocChanged(LINK_DOC_REF, pathOf("Position"));
		const result = collapseLinkOwnDocumentChanges({
			changes: [strayDocChanged],
			draftingLinkDocRefIndex: buildDraftingLinkDocRefIndex(childDocumentGraph, undefined)
		});

		expect(result).toEqual([buildLinkDocChanged(pathOf("Position"))]);
	});

	test("leaves a docChanged for a genuine child entity document untouched", () => {
		const childDocumentGraph = buildGraphWithLink(LINK_DOC_REF);
		const entityDocChanged = buildDocChanged(ENTITY_DOC_REF, pathOf("Name"));
		const result = collapseLinkOwnDocumentChanges({
			changes: [entityDocChanged],
			draftingLinkDocRefIndex: buildDraftingLinkDocRefIndex(childDocumentGraph, undefined)
		});

		expect(result).toEqual([entityDocChanged]);
	});

	test("prefers the child Document Graph's link over a colliding parentDocumentGraph entry (child-first union lookup)", () => {
		const childDocumentGraph = buildGraphWithLink(LINK_DOC_REF, "child-link");
		const parentDocumentGraph = buildGraphWithLink(LINK_DOC_REF, "parent-link");
		const strayDocChanged = buildDocChanged(LINK_DOC_REF, pathOf("Position"));
		const result = collapseLinkOwnDocumentChanges({
			changes: [strayDocChanged],
			draftingLinkDocRefIndex: buildDraftingLinkDocRefIndex(childDocumentGraph, parentDocumentGraph)
		});

		expect(result).toEqual([buildLinkDocChanged(pathOf("Position"), "child-link")]);
	});
});
