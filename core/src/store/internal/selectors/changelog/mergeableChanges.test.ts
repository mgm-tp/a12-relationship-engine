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

// Covers: ChangelogSelectors.mergeableChanges

import { test, expect, describe } from "vitest";

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { ParentLinkDescriptor } from "../../parentLinkDescriptor.js";
import { DocumentGraph } from "../../state.js";
import type { Changelog } from "../../state.js";

import { mergeableChanges } from "./mergeableChanges.js";

const ACTIVITY_ID = "test-activity";
const PARENT_RELATIONSHIP_NAME = "ParentChildRel";
const PARENT_RELATIONSHIP_ROLE = "parent";
const PARENT_INSTANCE = "ParentDocModel/1";

const PARENT_LINK_DESCRIPTOR: ParentLinkDescriptor = {
	parentInstance: PARENT_INSTANCE,
	parentRelationshipName: PARENT_RELATIONSHIP_NAME,
	parentRelationshipRole: PARENT_RELATIONSHIP_ROLE
};

function makeLinkRef(relationshipModel: string, role: string, docRef: string): Relationship.LinkRef {
	return {
		id: `${relationshipModel}-${docRef}`,
		linkDescriptor: { relationshipModel, entities: [{ role, docRef }] }
	};
}

function linkAdded(linkRef: Relationship.LinkRef, inherited?: boolean): Changelog.LinkAdded {
	return { kind: "linkAdded", linkId: linkRef.id, linkRef, inherited };
}

function stateWithChangelog(entries: Changelog.Change[], activityDescriptor?: Activity.Descriptor): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				descriptor: activityDescriptor,
				dataHolders: [
					{
						descriptor: { type: "changelog", feature: "relationship" },
						data: { changes: entries, checkpoints: [] }
					}
				]
			}
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.mergeableChanges", () => {
	test("excludes internal-only kinds and root document changes", () => {
		const rootDocChanged: Changelog.DocChanged = {
			kind: "docChanged",
			documentModelName: "M",
			docRef: DocumentGraph.ROOT_DOC_REF,
			document: {}
		};
		const cdmRootComputed: Changelog.CdmRootComputed = {
			kind: "cdmRootComputed",
			document: {},
			documentModelName: "M"
		};
		const own = linkAdded(makeLinkRef("OwnRel", "target", "doc-1"));

		const state = stateWithChangelog([rootDocChanged, cdmRootComputed, own]);

		const result = mergeableChanges(ACTIVITY_ID)(state);

		expect(result).toEqual([{ ...own, inherited: undefined }]);
	});

	test("excludes inherited entries when the activity has no matching ParentLinkDescriptor", () => {
		const inheritedLink = linkAdded(makeLinkRef("OtherRel", "target", "doc-2"), true);
		const own = linkAdded(makeLinkRef("OwnRel", "target", "doc-1"));

		const state = stateWithChangelog([inheritedLink, own]);

		const result = mergeableChanges(ACTIVITY_ID)(state);

		expect(result).toEqual([{ ...own, inherited: undefined }]);
	});

	test("keeps the injected parent link even though it is inherited, when the descriptor matches (A12RE-299)", () => {
		const parentLinkInjection = linkAdded(
			makeLinkRef(PARENT_RELATIONSHIP_NAME, PARENT_RELATIONSHIP_ROLE, PARENT_INSTANCE),
			true
		);
		const otherInherited = linkAdded(makeLinkRef("OtherRel", "target", "doc-2"), true);
		const own = linkAdded(makeLinkRef("OwnRel", "target", "doc-1"));

		const state = stateWithChangelog([parentLinkInjection, otherInherited, own], PARENT_LINK_DESCRIPTOR);

		const result = mergeableChanges(ACTIVITY_ID)(state);

		expect(result).toEqual([
			{ ...parentLinkInjection, inherited: undefined },
			{ ...own, inherited: undefined }
		]);
	});
});
