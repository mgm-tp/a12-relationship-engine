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

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { Changelog } from "../../state.js";
import type { FindLinkParams } from "../link/types.js";

import { deletedLink, deletedLinkByParticipants } from "./deletedLink.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "TestRel";
const LINK_ID = "link-1";

const PARAMS: FindLinkParams = {
	relationshipName: RELATIONSHIP_MODEL,
	source: { role: "source", docRef: "src-1" },
	target: { role: "target", docRef: "tgt-1" }
};

function makeLinkRef(): Relationship.LinkRef {
	return {
		id: LINK_ID,
		linkDescriptor: {
			relationshipModel: RELATIONSHIP_MODEL,
			entities: [
				{ role: "source", docRef: "src-1" },
				{ role: "target", docRef: "tgt-1" }
			]
		}
	};
}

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

function added(linkDocument?: object): Changelog.LinkAdded {
	return { kind: "linkAdded", linkId: LINK_ID, linkRef: makeLinkRef(), linkDocument };
}

function deleted(linkDocument?: object): Changelog.LinkDeleted {
	return { kind: "linkDeleted", linkId: LINK_ID, linkRef: makeLinkRef(), linkDocument };
}

function docChanged(linkDocument: object): Changelog.LinkDocChanged {
	return {
		kind: "linkDocChanged",
		linkId: LINK_ID,
		linkRef: makeLinkRef(),
		linkDocument,
		documentModelName: "M"
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.deletedLink capture precedence", () => {
	test("persisted link — a lone LinkDeleted with a captured document is recoverable with no LinkAdded anywhere", () => {
		const state = stateWith([deleted({ v: 1 })]);
		const expected = { outcome: "recoverable", linkRef: makeLinkRef(), linkDocument: { v: 1 } };

		expect(deletedLink(ACTIVITY_ID, LINK_ID)(state)).toEqual(expected);
		expect(deletedLinkByParticipants(ACTIVITY_ID, PARAMS)(state)).toEqual(expected);
	});

	test("precedence — the captured document on LinkDeleted wins over the backward scan", () => {
		const state = stateWith([added({ v: 1 }), docChanged({ v: 2 }), deleted({ v: 3 })]);
		const expected = { outcome: "recoverable", linkRef: makeLinkRef(), linkDocument: { v: 3 } };

		expect(deletedLink(ACTIVITY_ID, LINK_ID)(state)).toEqual(expected);
		expect(deletedLinkByParticipants(ACTIVITY_ID, PARAMS)(state)).toEqual(expected);
	});

	test("backward compatibility — no captured document falls back to the retained scan", () => {
		const state = stateWith([added({ v: 1 }), deleted()]);
		const expected = { outcome: "recoverable", linkRef: makeLinkRef(), linkDocument: { v: 1 } };

		expect(deletedLink(ACTIVITY_ID, LINK_ID)(state)).toEqual(expected);
		expect(deletedLinkByParticipants(ACTIVITY_ID, PARAMS)(state)).toEqual(expected);
	});

	test("no-link-document relationship — a bare LinkDeleted is still recoverable with an undefined document", () => {
		const state = stateWith([deleted()]);
		const expected = { outcome: "recoverable", linkRef: makeLinkRef(), linkDocument: undefined };

		expect(deletedLink(ACTIVITY_ID, LINK_ID)(state)).toEqual(expected);
		expect(deletedLinkByParticipants(ACTIVITY_ID, PARAMS)(state)).toEqual(expected);
	});
});
