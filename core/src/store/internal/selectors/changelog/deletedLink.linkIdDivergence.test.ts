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

// Defect-9 hardening: `Changelog.LinkAdded`/`LinkDeleted` declare `linkId` and `linkRef.id` as two
// independently-settable fields; nothing at the type level keeps them equal. All 4 real write sites
// happen to keep them equal by construction, but `deletedLink` must key on `change.linkId` like its
// siblings (`lifecycle.ts`, `effectiveChanges.ts`) to agree with them even if that ever diverges.
// This test constructs a synthetic changelog entry where they diverge and asserts agreement.

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { Changelog } from "../../state.js";

import { deletedLink } from "./deletedLink.js";
import { lifecycleStatesByLink } from "./lifecycle.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "TestRel";
const LINK_ID = "link-id-A";
const DIVERGENT_LINK_REF_ID = "link-ref-id-B";

function makeLinkRef(): Relationship.LinkRef {
	return {
		id: DIVERGENT_LINK_REF_ID,
		linkDescriptor: {
			relationshipModel: RELATIONSHIP_MODEL,
			entities: [
				{ role: "source", docRef: "src-1" },
				{ role: "target", docRef: "tgt-1" }
			]
		}
	};
}

const LINK_DOCUMENT = { note: "captured at add time" };

function stateWith(changes: Changelog.Change[]): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				dataHolders: [
					{ descriptor: { type: "changelog", feature: "relationship" }, data: { changes, checkpoints: [] } }
				]
			}
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.deletedLink (linkId/linkRef.id divergence)", () => {
	test("deletedLink and lifecycleStatesByLink agree on a synthetic entry where linkId !== linkRef.id", () => {
		const linkAdded: Changelog.LinkAdded = { kind: "linkAdded", linkId: LINK_ID, linkRef: makeLinkRef() };
		const linkDeleted: Changelog.LinkDeleted = { kind: "linkDeleted", linkId: LINK_ID, linkRef: makeLinkRef() };
		const state = stateWith([linkAdded, linkDeleted]);

		const lifecycleResult = lifecycleStatesByLink(ACTIVITY_ID, "src-1", RELATIONSHIP_MODEL, "target")(state);
		const deletedLinkResult = deletedLink(ACTIVITY_ID, LINK_ID)(state);

		expect(lifecycleResult.withdrawn).toEqual([LINK_ID]);
		expect(deletedLinkResult).toEqual({ outcome: "recoverable", linkRef: makeLinkRef(), linkDocument: undefined });
	});

	test("deletedLink queried by linkRef.id (the divergent field) finds nothing — linkId is the sole key", () => {
		const linkDeleted: Changelog.LinkDeleted = { kind: "linkDeleted", linkId: LINK_ID, linkRef: makeLinkRef() };
		const state = stateWith([linkDeleted]);

		expect(deletedLink(ACTIVITY_ID, DIVERGENT_LINK_REF_ID)(state)).toBeUndefined();
		expect(deletedLink(ACTIVITY_ID, LINK_ID)(state)).toEqual({
			outcome: "recoverable",
			linkRef: makeLinkRef(),
			linkDocument: undefined
		});
	});

	test("recovers the link document from the backward scan by linkId even when linkRef.id diverges", () => {
		const linkAdded: Changelog.LinkAdded = {
			kind: "linkAdded",
			linkId: LINK_ID,
			linkRef: makeLinkRef(),
			linkDocument: LINK_DOCUMENT
		};
		const linkDeleted: Changelog.LinkDeleted = { kind: "linkDeleted", linkId: LINK_ID, linkRef: makeLinkRef() };
		const state = stateWith([linkAdded, linkDeleted]);

		expect(deletedLink(ACTIVITY_ID, LINK_ID)(state)).toEqual({
			outcome: "recoverable",
			linkRef: makeLinkRef(),
			linkDocument: LINK_DOCUMENT
		});
	});
});
