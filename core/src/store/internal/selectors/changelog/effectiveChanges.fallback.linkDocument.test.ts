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

function linkAdded(
	linkId: string,
	sourceDocRef: string,
	targetDocRef: string,
	linkDocument?: object
): Changelog.LinkAdded {
	return { kind: "linkAdded", linkId, linkRef: makeLinkRef(linkId, sourceDocRef, targetDocRef), linkDocument };
}

function subDocumentGraphAdded(): Changelog.SubDocumentGraphAdded {
	return { kind: "subDocumentGraphAdded", relationshipModelName: RELATIONSHIP_MODEL, documents: {}, links: [] };
}

function loadedNode(docRef: string, document: object, documentModelName: string): DocumentGraph.Document {
	return { docRef, document, documentModelName, loadingState: "loaded" };
}

function link(linkId: string, sourceDocRef: string, targetDocRef: string, linkDocRef: string): DocumentGraph.Link {
	return { linkRef: makeLinkRef(linkId, sourceDocRef, targetDocRef), linkDocRef };
}

function documentGraph(
	documentsByDocRef: Record<string, DocumentGraph.Document>,
	linksById: Record<string, DocumentGraph.Link> = {}
): DocumentGraph {
	return {
		documents: { byDocRef: documentsByDocRef },
		links: { byId: linksById, linkIdsByDocId: {} },
		changelogIndex: 0
	};
}

function stateWithChangelogAndGraph(changes: Changelog.Change[], graph: DocumentGraph): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				descriptor: { model: "RootModel", instance: "root-doc-1" },
				dataHolders: [
					{ descriptor: { type: "changelog", feature: "relationship" }, data: { changes, checkpoints: [] } },
					{ descriptor: { type: "document_graph", feature: "relationship" }, data: graph, slices: {} }
				]
			}
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.changelog.effectiveChanges (fallback link document exclusion)", () => {
	test("a link's own document is not duplicated as a fallback docAdded alongside its linkAdded", () => {
		const linkDocRef = "LinkDoc_NEW_1";
		const linkDocument = { note: "embedded" };
		const graph = documentGraph(
			{ [linkDocRef]: loadedNode(linkDocRef, linkDocument, "LinkDocModel") },
			{ "link-1": link("link-1", "src-1", "tgt-1", linkDocRef) }
		);
		const state = stateWithChangelogAndGraph(
			[linkAdded("link-1", "src-1", "tgt-1", linkDocument), subDocumentGraphAdded()],
			graph
		);

		const result = effectiveChanges(ACTIVITY_ID)(state);
		const entriesForLinkDocRef = result.filter((change) => "docRef" in change && change.docRef === linkDocRef);

		expect(entriesForLinkDocRef).toHaveLength(0);
		expect(result).toEqual([expect.objectContaining({ kind: "linkAdded", linkId: "link-1", linkDocument })]);
	});

	test("preserves the fallback docAdded for a drafting document no link claims via linkDocRef", () => {
		const unclaimedDocRef = "UnclaimedDoc_NEW_1";
		const graph = documentGraph({ [unclaimedDocRef]: loadedNode(unclaimedDocRef, { a: 1 }, "UnclaimedModel") });
		const state = stateWithChangelogAndGraph([], graph);

		const result = effectiveChanges(ACTIVITY_ID)(state);

		expect(result).toEqual([
			expect.objectContaining({ kind: "docAdded", docRef: unclaimedDocRef, document: { a: 1 } })
		]);
	});
});
