// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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
