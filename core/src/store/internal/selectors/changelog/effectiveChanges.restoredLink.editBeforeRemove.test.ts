// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// Covers: ChangelogSelectors.effectiveChanges — a persisted link whose link document is edited, then the
// link removed and restored (A12RE-333). The restore cancels the deletion, but the edit made before the
// removal is still pending against the link the server holds, so it must survive as a `linkDocChanged`.

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { Changelog } from "../../state.js";

import { effectiveChanges } from "./effectiveChanges.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "TestRel";
const SOURCE_ROLE = "source";
const TARGET_ROLE = "target";
const LINK_ID = "link-1";
const SOURCE_DOC_REF = "src-1";
const TARGET_DOC_REF = "tgt-1";

function makeLinkRef(): Relationship.LinkRef {
	return {
		id: LINK_ID,
		linkDescriptor: {
			relationshipModel: RELATIONSHIP_MODEL,
			entities: [
				{ role: SOURCE_ROLE, docRef: SOURCE_DOC_REF },
				{ role: TARGET_ROLE, docRef: TARGET_DOC_REF }
			]
		}
	};
}

function linkAdded(): Changelog.LinkAdded {
	return { kind: "linkAdded", linkId: LINK_ID, linkRef: makeLinkRef() };
}

function linkDeleted(): Changelog.LinkDeleted {
	return { kind: "linkDeleted", linkId: LINK_ID, linkRef: makeLinkRef() };
}

function linkDocChanged(linkDocument: object): Changelog.Change {
	return { kind: "linkDocChanged", linkId: LINK_ID, linkRef: makeLinkRef(), linkDocument } as Changelog.Change;
}

function stateWithChangelog(changes: Changelog.Change[]): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				descriptor: { model: "RootModel", instance: "root-doc-1" },
				dataHolders: [
					{ descriptor: { type: "changelog", feature: "relationship" }, data: { changes, checkpoints: [] } }
				]
			}
		}
	};
}

function effectiveLinkChanges(changes: Changelog.Change[]): object[] {
	return effectiveChanges(ACTIVITY_ID)(stateWithChangelog(changes)).map((change) => ({
		kind: change.kind,
		linkDocument: "linkDocument" in change ? change.linkDocument : undefined
	}));
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.effectiveChanges (edit before remove, then restore)", () => {
	test("edit -> delete -> restore keeps the edit as the only request", () => {
		const result = effectiveLinkChanges([linkDocChanged({ note: "edited" }), linkDeleted(), linkAdded()]);

		expect(result).toEqual([{ kind: "linkDocChanged", linkDocument: { note: "edited" } }]);
	});

	test("edit -> delete -> restore -> edit: the later edit wins", () => {
		const result = effectiveLinkChanges([
			linkDocChanged({ note: "first" }),
			linkDeleted(),
			linkAdded(),
			linkDocChanged({ note: "second" })
		]);

		expect(result).toEqual([{ kind: "linkDocChanged", linkDocument: { note: "second" } }]);
	});

	test("edit -> delete -> restore -> delete deletes the link and drops the edit", () => {
		const result = effectiveLinkChanges([
			linkDocChanged({ note: "edited" }),
			linkDeleted(),
			linkAdded(),
			linkDeleted()
		]);

		expect(result).toEqual([{ kind: "linkDeleted", linkDocument: undefined }]);
	});

	test("edit -> delete -> restore -> delete -> restore keeps the edit through a second restore", () => {
		const result = effectiveLinkChanges([
			linkDocChanged({ note: "edited" }),
			linkDeleted(),
			linkAdded(),
			linkDeleted(),
			linkAdded()
		]);

		expect(result).toEqual([{ kind: "linkDocChanged", linkDocument: { note: "edited" } }]);
	});

	test("edit -> delete without a restore deletes the link and drops the edit", () => {
		const result = effectiveLinkChanges([linkDocChanged({ note: "edited" }), linkDeleted()]);

		expect(result).toEqual([{ kind: "linkDeleted", linkDocument: undefined }]);
	});
});
