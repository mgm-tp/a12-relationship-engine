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

import { applyLinkDocChanged } from "./applyLinkDocChanged.js";

function makeLinkRef(linkId: string): Relationship.LinkRef {
	return {
		id: linkId,
		linkDescriptor: {
			relationshipModel: "TestRel",
			entities: [
				{ role: "source", docRef: "src-1" },
				{ role: "target", docRef: "tgt-1" }
			]
		}
	};
}

type LinkDocumentBody = Changelog.LinkDocChanged.DocumentReplacement["linkDocument"];

function makeDocumentReplacement(
	linkId: string,
	linkDocument: LinkDocumentBody
): Changelog.LinkDocChanged.DocumentReplacement {
	return {
		kind: "linkDocChanged",
		linkId,
		linkRef: makeLinkRef(linkId),
		linkDocument,
		documentModelName: "ChangeSuppliedModel"
	};
}

function makeGraph(link: DocumentGraph.Link, documents: DocumentGraph.Documents["byDocRef"] = {}): DocumentGraph {
	return {
		documents: { byDocRef: documents },
		links: { byId: { "link-1": link }, linkIdsByDocId: {} },
		changelogIndex: 0
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.documentGraph.changes.applyLinkDocChanged", () => {
	test("replacement uses change.documentModelName even when the loaded node carries a different name", () => {
		const graph = makeGraph(
			{ linkRef: makeLinkRef("link-1"), linkDocRef: "link-doc-1" },
			{
				"link-doc-1": {
					docRef: "link-doc-1",
					document: { foo: "old" },
					documentModelName: "NodeModel",
					loadingState: "loaded"
				}
			}
		);
		const change = makeDocumentReplacement("link-1", { foo: "new" });

		const result = applyLinkDocChanged(graph, change, []);

		const updatedNode = result.documents.byDocRef["link-doc-1"];

		expect(updatedNode?.loadingState).toBe("loaded");
		expect(updatedNode?.loadingState === "loaded" ? updatedNode.documentModelName : undefined).toBe(
			"ChangeSuppliedModel"
		);
		expect(updatedNode?.loadingState === "loaded" ? updatedNode.document : undefined).toEqual({ foo: "new" });
	});

	test("replacement on a non-loaded node still applies with the change's model name", () => {
		const graph = makeGraph(
			{ linkRef: makeLinkRef("link-1"), linkDocRef: "link-doc-1" },
			{
				"link-doc-1": { docRef: "link-doc-1", loadingState: "missing" }
			}
		);
		const change = makeDocumentReplacement("link-1", { foo: "new" });

		const result = applyLinkDocChanged(graph, change, []);

		const updatedNode = result.documents.byDocRef["link-doc-1"];

		expect(updatedNode?.loadingState).toBe("loaded");
		expect(updatedNode?.loadingState === "loaded" ? updatedNode.documentModelName : undefined).toBe(
			"ChangeSuppliedModel"
		);
	});

	test("no linkDocument leaves the graph unchanged (falls through to the field patch branch, no model resolvable)", () => {
		const graph = makeGraph({ linkRef: makeLinkRef("link-1"), linkDocRef: "link-doc-1" });
		const fieldPatch: Changelog.LinkDocChanged.FieldPatch = {
			kind: "linkDocChanged",
			linkId: "link-1",
			linkRef: makeLinkRef("link-1"),
			documentModelName: "ChangeSuppliedModel",
			path: [],
			value: "unused"
		};

		const result = applyLinkDocChanged(graph, fieldPatch, []);

		expect(result).toEqual(graph);
	});

	test("unknown linkId leaves the graph unchanged", () => {
		const graph = makeGraph({ linkRef: makeLinkRef("link-1"), linkDocRef: "link-doc-1" });
		const change = makeDocumentReplacement("unknown-link", { foo: "new" });

		const result = applyLinkDocChanged(graph, change, []);

		expect(result).toEqual(graph);
	});

	test("replacement with missing documentModelName leaves the graph unchanged (defensive guard for seeded/deserialized payloads)", () => {
		const graph = makeGraph({ linkRef: makeLinkRef("link-1"), linkDocRef: "link-doc-1" });
		const validReplacement = makeDocumentReplacement("link-1", { foo: "new" });
		// Intentionally invalid: documentModelName undefined exercises the defensive-guard rejection path.
		const change = { ...validReplacement, documentModelName: undefined } as unknown as Changelog.LinkDocChanged;

		const result = applyLinkDocChanged(graph, change, []);

		expect(result).toEqual(graph);
	});
});
