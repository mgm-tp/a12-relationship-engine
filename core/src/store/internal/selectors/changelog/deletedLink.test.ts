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

function makeLinkRef(linkId = LINK_ID): Relationship.LinkRef {
	return {
		id: linkId,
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

function stateWithoutChangelogHolder(): object {
	return {
		activities: {
			[ACTIVITY_ID]: { id: ACTIVITY_ID, dataHolders: [] }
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

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.deletedLink", () => {
	test("no changelog data holder at all returns undefined", () => {
		const state = stateWithoutChangelogHolder();

		expect(deletedLink(ACTIVITY_ID, LINK_ID)(state)).toBeUndefined();
		expect(deletedLinkByParticipants(ACTIVITY_ID, PARAMS)(state)).toBeUndefined();
	});

	test("add then delete recovers the doc from LinkAdded", () => {
		const state = stateWith([added({ v: 1 }), deleted()]);

		expect(deletedLink(ACTIVITY_ID, LINK_ID)(state)).toEqual({
			outcome: "recoverable",
			linkRef: makeLinkRef(),
			linkDocument: { v: 1 }
		});
		expect(deletedLinkByParticipants(ACTIVITY_ID, PARAMS)(state)).toEqual({
			outcome: "recoverable",
			linkRef: makeLinkRef(),
			linkDocument: { v: 1 }
		});
	});

	test("add, LinkDocChanged, then delete recovers the newest doc below the deletion", () => {
		const state = stateWith([added({ v: 1 }), docChanged({ v: 2 }), deleted()]);

		expect(deletedLink(ACTIVITY_ID, LINK_ID)(state)).toMatchObject({ outcome: "recoverable", linkDocument: { v: 2 } });
		expect(deletedLinkByParticipants(ACTIVITY_ID, PARAMS)(state)).toMatchObject({
			outcome: "recoverable",
			linkDocument: { v: 2 }
		});
	});

	test("bare LinkDeleted with no history or captured document is still restorable as an edge", () => {
		const state = stateWith([deleted()]);
		const expected = { outcome: "recoverable", linkRef: makeLinkRef(), linkDocument: undefined };

		expect(deletedLink(ACTIVITY_ID, LINK_ID)(state)).toEqual(expected);
		expect(deletedLinkByParticipants(ACTIVITY_ID, PARAMS)(state)).toEqual(expected);
	});

	test("no matching lifecycle entry returns undefined", () => {
		const state = stateWith([]);

		expect(deletedLink(ACTIVITY_ID, LINK_ID)(state)).toBeUndefined();
		expect(deletedLinkByParticipants(ACTIVITY_ID, PARAMS)(state)).toBeUndefined();
	});

	test("delete then add — newest matching entry is a LinkAdded — is existing", () => {
		const state = stateWith([deleted(), added({ v: 1 })]);

		expect(deletedLink(ACTIVITY_ID, LINK_ID)(state)).toEqual({ outcome: "existing" });
		expect(deletedLinkByParticipants(ACTIVITY_ID, PARAMS)(state)).toEqual({ outcome: "existing" });
	});

	test("delete, add, delete — newest matching entry decides recoverable", () => {
		const state = stateWith([deleted(), added({ v: 1 }), deleted()]);
		const expected = { outcome: "recoverable", linkRef: makeLinkRef(), linkDocument: { v: 1 } };

		expect(deletedLink(ACTIVITY_ID, LINK_ID)(state)).toEqual(expected);
		expect(deletedLinkByParticipants(ACTIVITY_ID, PARAMS)(state)).toEqual(expected);
	});

	test("delete, add, delete, add — newest matching entry decides existing", () => {
		const state = stateWith([deleted(), added({ v: 1 }), deleted(), added({ v: 2 })]);

		expect(deletedLink(ACTIVITY_ID, LINK_ID)(state)).toEqual({ outcome: "existing" });
		expect(deletedLinkByParticipants(ACTIVITY_ID, PARAMS)(state)).toEqual({ outcome: "existing" });
	});

	test("byParticipants normalizes entity order; byId returns the raw linkRef", () => {
		const reversedLinkRef: Relationship.LinkRef = {
			id: LINK_ID,
			linkDescriptor: {
				relationshipModel: RELATIONSHIP_MODEL,
				entities: [
					{ role: "target", docRef: "tgt-1" },
					{ role: "source", docRef: "src-1" }
				]
			}
		};
		const reversedAdded: Changelog.LinkAdded = { kind: "linkAdded", linkId: LINK_ID, linkRef: reversedLinkRef };
		const reversedDeleted: Changelog.LinkDeleted = { kind: "linkDeleted", linkId: LINK_ID, linkRef: reversedLinkRef };
		const state = stateWith([reversedAdded, reversedDeleted]);

		const byId = deletedLink(ACTIVITY_ID, LINK_ID)(state);
		const byParticipants = deletedLinkByParticipants(ACTIVITY_ID, PARAMS)(state);

		expect(byId).toMatchObject({ outcome: "recoverable", linkRef: reversedLinkRef });
		expect(byParticipants).toMatchObject({ outcome: "recoverable", linkRef: makeLinkRef() });
	});
});
