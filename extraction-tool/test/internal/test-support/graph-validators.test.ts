// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { it, expect, describe } from "vitest";

import { assertReachability, assertDeletionSafety } from "./graph-validators.js";
import { buildModelIndex } from "./model-index.js";
import type { IndexedModel } from "./model-index.js";

function createModel(
	id: string,
	modelType: string,
	references: readonly string[] = [],
	contentReferences: readonly string[] = []
): IndexedModel {
	return {
		header: {
			id,
			modelType,
			modelReferences: references.map((reference) => ({
				purpose: "test-reference",
				modelType: "query",
				reference
			}))
		},
		content: {
			component: {
				queryModel: contentReferences[0]
			},
			links: contentReferences.slice(1).map((reference) => ({ reference }))
		},
		path: `${id}.json`
	};
}

describe("graph-validators", () => {
	it("passes when a generated artifact has an inbound reference", () => {
		const index = buildModelIndex([
			createModel("overview-a", "overview", ["query-a"]),
			createModel("query-a", "query")
		]);

		expect(() => assertReachability(index, ["query-a"])).not.toThrow();
	});

	it("fails when a generated artifact has no inbound reference", () => {
		const index = buildModelIndex([createModel("query-a", "query")]);

		expect(() => assertReachability(index, ["query-a"])).toThrow(
			"reachability invariant broken: generated artifact(s) have no inbound reference: query-a"
		);
	});

	it("passes when an orphan generated artifact is allowlisted", () => {
		const index = buildModelIndex([createModel("query-a", "query")]);

		expect(() => assertReachability(index, ["query-a"], ["query-a"])).not.toThrow();
	});

	it("fails when a surviving model references a deleted id", () => {
		const index = buildModelIndex([
			createModel("overview-a", "overview", [], ["deleted-document"]),
			createModel("deleted-document", "document")
		]);

		expect(() => assertDeletionSafety(index, ["deleted-document"])).toThrow(
			"deletion-safety invariant broken: surviving model(s) still reference deleted id(s): overview-a -> deleted-document"
		);
	});

	it("passes when a deleted id has no surviving inbound references", () => {
		const index = buildModelIndex([createModel("overview-a", "overview"), createModel("deleted-document", "document")]);

		expect(() => assertDeletionSafety(index, ["deleted-document"])).not.toThrow();
	});
});
