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

import { describe, expect, test } from "vitest";

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { Changelog, DocumentGraph } from "../../../../store/index.js";

import { resolvePreviouslyMergedDocRef } from "./resolvePreviouslyMergedDocRef.js";

const RELATIONSHIP_NAME = "CategoryCategory";
const PARENT_ROLE = "ParentCategory";
const CHILD_ROLE = "ChildCategory";
const DOCUMENT_MODEL = "Category-document";
const PARENT_INSTANCE = "Category-document/1";
const CHILD_DOC_REF = "Category-document_NEW_5";
const LINK_ID = "link-1";

function buildDocumentGraphWithLink(linkId: string, entities: Relationship.LinkEntitySpec[]): DocumentGraph {
	return {
		documents: { byDocRef: {} },
		links: {
			byId: {
				[linkId]: { linkRef: { id: linkId, linkDescriptor: { relationshipModel: RELATIONSHIP_NAME, entities } } }
			},
			linkIdsByDocId: {}
		},
		changelogIndex: 0
	};
}

function resolveReuse(
	descriptor: Activity.Descriptor,
	parentDocumentGraph: DocumentGraph,
	parentRootDocRef: string,
	changes: readonly Changelog.Change[] = []
): string | undefined {
	return resolvePreviouslyMergedDocRef({
		descriptor,
		draftingDocRef: descriptor.instance ?? CHILD_DOC_REF,
		changes,
		activityChangelogChanges: [],
		parentDocumentGraph,
		parentRootDocRef
	});
}

describe("resolvePreviouslyMergedDocRef", () => {
	const linkGraph = buildDocumentGraphWithLink(LINK_ID, [
		{ role: PARENT_ROLE, docRef: PARENT_INSTANCE },
		{ role: CHILD_ROLE, docRef: CHILD_DOC_REF }
	]);

	test("reopen descriptor carrying targetRole reuses via role match", () => {
		const descriptor: Activity.Descriptor = {
			instance: CHILD_DOC_REF,
			model: DOCUMENT_MODEL,
			selectedLinkId: LINK_ID,
			targetRole: CHILD_ROLE,
			sourceRole: PARENT_ROLE,
			sourceDocRef: PARENT_INSTANCE
		};

		expect(resolveReuse(descriptor, linkGraph, PARENT_INSTANCE)).toBe(CHILD_DOC_REF);
	});

	test("add-flow descriptor carrying the ParentLinkDescriptor trio reuses via role exclusion", () => {
		const linkAdded: Changelog.LinkAdded = {
			kind: "linkAdded",
			linkId: LINK_ID,
			linkRef: {
				id: LINK_ID,
				linkDescriptor: {
					relationshipModel: RELATIONSHIP_NAME,
					entities: [
						{ role: PARENT_ROLE, docRef: PARENT_INSTANCE },
						{ role: CHILD_ROLE, docRef: CHILD_DOC_REF }
					]
				}
			}
		};
		const descriptor: Activity.Descriptor = {
			instance: CHILD_DOC_REF,
			model: DOCUMENT_MODEL,
			parentInstance: PARENT_INSTANCE,
			parentRelationshipName: RELATIONSHIP_NAME,
			parentRelationshipRole: PARENT_ROLE
		};

		expect(resolveReuse(descriptor, linkGraph, PARENT_INSTANCE, [linkAdded])).toBe(CHILD_DOC_REF);
	});

	test("a drafting parent-root docRef is never reused, even when the target-role entity points at it", () => {
		const draftingParentRootDocRef = "Category-document_NEW_9";
		const documentGraph = buildDocumentGraphWithLink("guard-link", [
			{ role: PARENT_ROLE, docRef: PARENT_INSTANCE },
			{ role: CHILD_ROLE, docRef: draftingParentRootDocRef }
		]);
		const descriptor: Activity.Descriptor = {
			model: DOCUMENT_MODEL,
			instance: draftingParentRootDocRef,
			selectedLinkId: "guard-link",
			targetRole: CHILD_ROLE
		};

		expect(resolveReuse(descriptor, documentGraph, draftingParentRootDocRef)).toBeUndefined();
	});

	test("nested-child descriptor whose inherited link resolves to the parent's own root docRef mints instead of reusing", () => {
		// `extendParentActivityDescriptor` copies the parent's `selectedLinkId`/`targetRole` onto the
		// nested child unchanged, so a naive resolver would return the parent's own root docRef here.
		const parentOwnRootDocRef = "Address-document_NEW_2";
		const parentOwnLinkGraph = buildDocumentGraphWithLink("parent-link", [
			{ role: PARENT_ROLE, docRef: parentOwnRootDocRef },
			{ role: "OtherRole", docRef: "Other-document/9" }
		]);
		const nestedChildDescriptor: Activity.Descriptor = {
			instance: CHILD_DOC_REF,
			model: DOCUMENT_MODEL,
			selectedLinkId: "parent-link",
			targetRole: PARENT_ROLE
		};

		expect(resolveReuse(nestedChildDescriptor, parentOwnLinkGraph, parentOwnRootDocRef)).toBeUndefined();
	});
});
