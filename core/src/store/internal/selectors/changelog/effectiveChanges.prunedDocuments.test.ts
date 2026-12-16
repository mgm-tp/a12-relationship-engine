// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import type { Changelog, DocumentGraph } from "../../state.js";

import { effectiveChanges } from "./effectiveChanges.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_MODEL = "TestRel";
const SOURCE_ROLE = "source";
const TARGET_ROLE = "target";

function makeLinkRef(linkId: string, sourceDocRef: string, targetDocRef: string): Relationship.LinkRef {
	return {
		id: linkId,
		linkDescriptor: {
			relationshipModel: RELATIONSHIP_MODEL,
			entities: [
				{ role: SOURCE_ROLE, docRef: sourceDocRef },
				{ role: TARGET_ROLE, docRef: targetDocRef }
			]
		}
	};
}

function linkDeleted(
	linkId: string,
	sourceDocRef: string,
	targetDocRef: string,
	linkDocRef?: string
): Changelog.LinkDeleted {
	return { kind: "linkDeleted", linkId, linkRef: makeLinkRef(linkId, sourceDocRef, targetDocRef), linkDocRef };
}

function docChanged(docRef: string, document: object, documentModelName: string): Changelog.DocChanged {
	return { kind: "docChanged", docRef, document, documentModelName };
}

function docAdded(docRef: string, document: object, documentModelName: string): Changelog.DocAdded {
	return { kind: "docAdded", docRef, document, documentModelName };
}

function loadedNode(docRef: string, document: object, documentModelName: string): DocumentGraph.Document {
	return { docRef, document, documentModelName, loadingState: "loaded" };
}

function documentGraph(documentsByDocRef: Record<string, DocumentGraph.Document>): DocumentGraph {
	return {
		documents: { byDocRef: documentsByDocRef },
		links: { byId: {}, linkIdsByDocId: {} },
		changelogIndex: 0
	};
}

function stateWithChangelogAndGraph(changes: Changelog.Change[], graph?: DocumentGraph): object {
	const dataHolders: object[] = [
		{ descriptor: { type: "changelog", feature: "relationship" }, data: { changes, checkpoints: [] } }
	];

	if (graph) {
		dataHolders.push({ descriptor: { type: "document_graph", feature: "relationship" }, data: graph, slices: {} });
	}

	return {
		activities: {
			[ACTIVITY_ID]: { id: ACTIVITY_ID, descriptor: { model: "RootModel", instance: "root-doc-1" }, dataHolders }
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.effectiveChanges (pruned document purge)", () => {
	test("drops a docChanged for a link's own document once the link is deleted and its node pruned from the graph", () => {
		const targetDocRef = "LegalEntity-document/ADDLegalEntity2";
		const graph = documentGraph({ "root-doc-1": loadedNode("root-doc-1", {}, "RootModel") });
		const state = stateWithChangelogAndGraph(
			[
				docChanged(targetDocRef, { name: "edited" }, "LegalEntityModel"),
				linkDeleted("link-1", "root-doc-1", targetDocRef, targetDocRef)
			],
			graph
		);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result.some((change) => "docRef" in change && change.docRef === targetDocRef)).toBe(false);
		expect(result).toEqual([expect.objectContaining({ kind: "linkDeleted", linkId: "link-1" })]);
	});

	test("drops a docAdded for a docRef missing from the graph", () => {
		const prunedDocRef = "PrunedDoc_NEW_1";
		const graph = documentGraph({ "root-doc-1": loadedNode("root-doc-1", {}, "RootModel") });
		const state = stateWithChangelogAndGraph([docAdded(prunedDocRef, { name: "new" }, "SomeModel")], graph);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result.some((change) => "docRef" in change && change.docRef === prunedDocRef)).toBe(false);
	});

	test("retains a docChanged for a docRef that is a loaded node in the graph", () => {
		const retainedDocRef = "root-doc-1";
		const graph = documentGraph({ [retainedDocRef]: loadedNode(retainedDocRef, { name: "kept" }, "RootModel") });
		const state = stateWithChangelogAndGraph([docChanged(retainedDocRef, { name: "kept" }, "RootModel")], graph);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result).toEqual([expect.objectContaining({ kind: "docChanged", docRef: retainedDocRef })]);
	});

	test("is a no-op without a document graph data holder", () => {
		const docRef = "SomeDoc_NEW_1";
		const state = stateWithChangelogAndGraph([docChanged(docRef, { name: "edited" }, "SomeModel")]);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result).toEqual([expect.objectContaining({ kind: "docChanged", docRef })]);
	});

	test("does not resurrect a pruned docRef as a fallback, but still emits the fallback for an unclaimed drafting doc", () => {
		const prunedDocRef = "PrunedDoc_NEW_1";
		const unclaimedDocRef = "UnclaimedDoc_NEW_1";
		const graph = documentGraph({
			[unclaimedDocRef]: loadedNode(unclaimedDocRef, { a: 1 }, "UnclaimedModel")
		});
		const state = stateWithChangelogAndGraph([docChanged(prunedDocRef, { name: "edited" }, "SomeModel")], graph);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result).toEqual([
			expect.objectContaining({ kind: "docAdded", docRef: unclaimedDocRef, document: { a: 1 } })
		]);
	});
});
