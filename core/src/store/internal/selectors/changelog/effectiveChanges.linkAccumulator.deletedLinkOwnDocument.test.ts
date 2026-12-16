// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { Changelog, DocumentGraph } from "../../state.js";

import { effectiveChanges } from "./effectiveChanges.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "TestRel";

function makeLinkRef(linkId: string, sourceDocRef: string, targetDocRef: string): Relationship.LinkRef {
	return {
		id: linkId,
		linkDescriptor: {
			relationshipModel: RELATIONSHIP_MODEL,
			entities: [
				{ role: "source", docRef: sourceDocRef },
				{ role: "target", docRef: targetDocRef }
			]
		}
	};
}

function linkAdded(linkId: string, sourceDocRef: string, targetDocRef: string): Changelog.LinkAdded {
	return { kind: "linkAdded", linkId, linkRef: makeLinkRef(linkId, sourceDocRef, targetDocRef), linkDocument: {} };
}

function linkDeleted(
	linkId: string,
	sourceDocRef: string,
	targetDocRef: string,
	linkDocRef: string
): Changelog.LinkDeleted {
	return { kind: "linkDeleted", linkId, linkRef: makeLinkRef(linkId, sourceDocRef, targetDocRef), linkDocRef };
}

function docChanged(docRef: string): Changelog.DocChanged {
	return { kind: "docChanged", docRef, documentModelName: "TestDocModel", document: { note: "edited" } };
}

function stateWithChangelog(changes: Changelog.Change[], documentGraph?: DocumentGraph): object {
	const dataHolders = [
		{ descriptor: { type: "changelog", feature: "relationship" }, data: { changes, checkpoints: [] } },
		...(documentGraph ? [{ descriptor: { type: "document_graph", feature: "relationship" }, data: documentGraph }] : [])
	];

	return {
		activities: {
			[ACTIVITY_ID]: { id: ACTIVITY_ID, descriptor: { model: "RootModel", instance: "root-doc-1" }, dataHolders }
		}
	};
}

function documentGraphWithLink(linkId: string, linkDocRef: string): DocumentGraph {
	return {
		documents: {
			byDocRef: {
				[linkDocRef]: {
					docRef: linkDocRef,
					document: {},
					documentModelName: "TestDocModel",
					loadingState: "loaded"
				}
			}
		},
		links: { byId: { [linkId]: { linkRef: makeLinkRef(linkId, "src-2", "tgt-2"), linkDocRef } }, linkIdsByDocId: {} },
		changelogIndex: 0
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.effectiveChanges (deleted link own-document retraction)", () => {
	test("a docChanged for a deleted link's own docRef, created earlier than the linkDeleted entry, is excluded", () => {
		const state = stateWithChangelog([
			docChanged("link-1____link_doc"),
			linkDeleted("link-1", "src-1", "tgt-1", "link-1____link_doc")
		]);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result).toEqual([expect.objectContaining({ kind: "linkDeleted", linkId: "link-1" })]);
	});

	test("same retraction applies to the add-then-delete-neutralised (hasEverAdded) case", () => {
		const state = stateWithChangelog([
			docChanged("link-1____link_doc"),
			linkAdded("link-1", "src-1", "tgt-1"),
			linkDeleted("link-1", "src-1", "tgt-1", "link-1____link_doc")
		]);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result).toEqual([]);
	});

	test("a still-active link's own-document edit is retained", () => {
		const state = stateWithChangelog([linkAdded("link-1", "src-1", "tgt-1"), docChanged("link-1____link_doc")]);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result).toEqual(
			expect.arrayContaining([expect.objectContaining({ kind: "docChanged", docRef: "link-1____link_doc" })])
		);
	});

	test("a restored persisted link keeps its own-document change (not retracted)", () => {
		const state = stateWithChangelog(
			[
				docChanged("link-1____link_doc"),
				linkDeleted("link-1", "src-1", "tgt-1", "link-1____link_doc"),
				linkAdded("link-1", "src-1", "tgt-1")
			],
			documentGraphWithLink("link-1", "link-1____link_doc")
		);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result).toEqual([expect.objectContaining({ kind: "docChanged", docRef: "link-1____link_doc" })]);
	});

	test("a persisted link restored then deleted again retracts its own-document change", () => {
		const state = stateWithChangelog([
			docChanged("link-1____link_doc"),
			linkDeleted("link-1", "src-1", "tgt-1", "link-1____link_doc"),
			linkAdded("link-1", "src-1", "tgt-1"),
			linkDeleted("link-1", "src-1", "tgt-1", "link-1____link_doc")
		]);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result).toEqual([expect.objectContaining({ kind: "linkDeleted", linkId: "link-1" })]);
	});
});
