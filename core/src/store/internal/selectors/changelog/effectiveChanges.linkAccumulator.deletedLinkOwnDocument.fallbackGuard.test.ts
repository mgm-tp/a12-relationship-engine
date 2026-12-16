// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { Changelog } from "../../state.js";
import type { DocumentGraph as DocumentGraphState } from "../../state.js";

import { effectiveChanges } from "./effectiveChanges.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "TestRel";
const LINK_ID = "link_NEW_1";
const LINK_DOC_REF = `${LINK_ID}____link_doc`;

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

function linkDeleted(
	linkId: string,
	sourceDocRef: string,
	targetDocRef: string,
	linkDocRef: string
): Changelog.LinkDeleted {
	return { kind: "linkDeleted", linkId, linkRef: makeLinkRef(linkId, sourceDocRef, targetDocRef), linkDocRef };
}

function docChanged(docRef: string): Changelog.DocChanged {
	return { kind: "docChanged", docRef, documentModelName: "TestLinkDocModel", document: { note: "stale" } };
}

function documentGraphStillCarryingDocRef(docRef: string): DocumentGraphState {
	return {
		documents: {
			byDocRef: {
				[docRef]: { docRef, document: { note: "stale" }, documentModelName: "TestLinkDocModel", loadingState: "loaded" }
			}
		},
		links: { byId: {}, linkIdsByDocId: {} },
		changelogIndex: 0
	};
}

function documentGraphWithUnrelatedDraftingDocument(
	retractedDocRef: string,
	unrelatedDocRef: string
): DocumentGraphState {
	return {
		documents: {
			byDocRef: {
				[retractedDocRef]: {
					docRef: retractedDocRef,
					document: { note: "stale" },
					documentModelName: "TestLinkDocModel",
					loadingState: "loaded"
				},
				[unrelatedDocRef]: {
					docRef: unrelatedDocRef,
					document: { note: "fresh" },
					documentModelName: "TestModel",
					loadingState: "loaded"
				}
			}
		},
		links: { byId: {}, linkIdsByDocId: {} },
		changelogIndex: 0
	};
}

function stateWithChangelog(changes: Changelog.Change[], documentGraph: DocumentGraphState): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				descriptor: { model: "RootModel", instance: "root-doc-1" },
				dataHolders: [
					{ descriptor: { type: "changelog", feature: "relationship" }, data: { changes, checkpoints: [] } },
					{ descriptor: { type: "document_graph", feature: "relationship" }, data: documentGraph, slices: {} }
				]
			}
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.effectiveChanges (retraction vs. fallback-branch regression)", () => {
	test("retracting the last doc-change entry does not let appendFallbackChanges resurrect it", () => {
		const state = stateWithChangelog(
			[docChanged(LINK_DOC_REF), linkDeleted(LINK_ID, "src-1", "tgt-1", LINK_DOC_REF)],
			documentGraphStillCarryingDocRef(LINK_DOC_REF)
		);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result).toEqual([expect.objectContaining({ kind: "linkDeleted", linkId: LINK_ID })]);
		expect(result.some((change) => Changelog.DocAdded.isInstance(change) && change.docRef === LINK_DOC_REF)).toBe(
			false
		);
	});

	test("widened fallback recovers an unrelated drafting document while still not resurrecting the retracted one", () => {
		const unrelatedDocRef = "Model_NEW_3";
		const state = stateWithChangelog(
			[docChanged(LINK_DOC_REF), linkDeleted(LINK_ID, "src-1", "tgt-1", LINK_DOC_REF)],
			documentGraphWithUnrelatedDraftingDocument(LINK_DOC_REF, unrelatedDocRef)
		);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result).toEqual([
			expect.objectContaining({ kind: "linkDeleted", linkId: LINK_ID }),
			expect.objectContaining({ kind: "docAdded", docRef: unrelatedDocRef })
		]);
	});
});
