// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { DataGraph as OEDataGraph, JSONDocument } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import type { DocumentGraph } from "../state.js";

import { OEDataGraphUtils } from "./OEDataGraphUtils.js";

function row(id: string, fields: Record<string, unknown> = {}, linkId?: string): JSONDocument {
	return { id, modelId: "Person", ...(linkId !== undefined && { linkId }), ...fields };
}

function documentGraphOf(
	byDocRef: Record<string, { loadingState: string; document: Record<string, unknown> }>
): DocumentGraph {
	return { documents: { byDocRef } } as unknown as DocumentGraph;
}

describe("com.mgmtp.a12.relationshipengine-core.store.internal.utils.OEDataGraphUtils rows", () => {
	describe("patchDocuments", () => {
		test("merges the loaded Document Graph version into the row and keeps the row identity", () => {
			const graph: OEDataGraph = { documents: [row("doc-1", { name: "old" }, "link-1")] };
			const documentGraph = documentGraphOf({
				"doc-1": { loadingState: "loaded", document: { id: "other", modelId: "Other", linkId: "x", name: "new" } }
			});

			const result = OEDataGraphUtils.patchDocuments(graph, documentGraph);

			expect(result.documents).toStrictEqual([row("doc-1", { name: "new" }, "link-1")]);
		});

		test("returns the same graph when no row changes", () => {
			const graph: OEDataGraph = { documents: [row("doc-1", { name: "same" }), undefined] };
			const documentGraph = documentGraphOf({ "doc-1": { loadingState: "loaded", document: { name: "same" } } });

			expect(OEDataGraphUtils.patchDocuments(graph, documentGraph)).toBe(graph);
		});

		test("keeps the patched row object while its document is unchanged, so a table re-renders only changed rows", () => {
			const graph: OEDataGraph = { documents: [row("doc-1", { address: { city: "Berlin" } })] };
			const loaded = { address: { city: "Berlin" } };
			const documentGraph = documentGraphOf({ "doc-1": { loadingState: "loaded", document: loaded } });

			const first = OEDataGraphUtils.patchDocuments(graph, documentGraph).documents[0];
			const again = OEDataGraphUtils.patchDocuments(
				graph,
				documentGraphOf({ "doc-1": { loadingState: "loaded", document: loaded } })
			).documents[0];
			const edited = OEDataGraphUtils.patchDocuments(
				graph,
				documentGraphOf({ "doc-1": { loadingState: "loaded", document: { address: { city: "Hamburg" } } } })
			).documents[0];

			expect(again).toBe(first);
			expect(edited).not.toBe(first);
			expect(edited).toStrictEqual(row("doc-1", { address: { city: "Hamburg" } }));
		});

		test("leaves rows whose document is not loaded", () => {
			const graph: OEDataGraph = { documents: [row("doc-1", { name: "old" })] };
			const documentGraph = documentGraphOf({ "doc-1": { loadingState: "loading", document: { name: "new" } } });

			expect(OEDataGraphUtils.patchDocuments(graph, documentGraph)).toBe(graph);
		});
	});

	describe("prependDocuments", () => {
		test("puts new rows first in the given order", () => {
			const graph: OEDataGraph = { documents: [row("doc-1")] };

			const result = OEDataGraphUtils.prependDocuments(graph, [row("draft-1"), row("draft-2")]);

			expect(result.documents.map((document) => document?.id)).toStrictEqual(["draft-1", "draft-2", "doc-1"]);
		});

		test("replaces a row already present instead of listing it twice", () => {
			const graph: OEDataGraph = { documents: [row("doc-1", { name: "old" })] };

			const result = OEDataGraphUtils.prependDocuments(graph, [row("doc-1", { name: "new" })]);

			expect(result.documents).toStrictEqual([row("doc-1", { name: "new" })]);
		});

		test("returns the same graph without rows", () => {
			const graph: OEDataGraph = { documents: [row("doc-1")] };

			expect(OEDataGraphUtils.prependDocuments(graph, [])).toBe(graph);
		});
	});

	describe("removeDocuments", () => {
		test("drops rows by document id", () => {
			const graph: OEDataGraph = { documents: [row("doc-1"), row("doc-2")] };

			const result = OEDataGraphUtils.removeDocuments(graph, ["doc-1"], "id");

			expect(result.documents.map((document) => document?.id)).toStrictEqual(["doc-2"]);
		});

		test("drops rows by link id and keeps rows without one", () => {
			const graph: OEDataGraph = { documents: [row("doc-1", {}, "link-1"), row("doc-1", {}, "link-2"), row("doc-3")] };

			const result = OEDataGraphUtils.removeDocuments(graph, ["link-1"], "linkId");

			expect(result.documents.map((document) => document?.linkId)).toStrictEqual(["link-2", undefined]);
		});

		test("returns the same graph when nothing is removed", () => {
			const graph: OEDataGraph = { documents: [row("doc-1")] };

			expect(OEDataGraphUtils.removeDocuments(graph, ["doc-9"], "id")).toBe(graph);
		});
	});
});
