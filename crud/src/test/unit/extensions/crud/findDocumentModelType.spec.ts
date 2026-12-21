// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, test, expect } from "vitest";

import { type ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { findDocumentModelType } from "../../../../internal/utils/use-document-model-type.js";

describe("com.mgmtp.a12.client.lib.extensions.crud.internal", () => {
	describe("findDocumentModelType", () => {
		describe("given an empty modelgraph", () => {
			test("returns just the reference as a dmType", () => {
				const EMPTY_MODEL_GRAPH: ModelGraph = {
					composeDocumentModels: [],
					documentModels: [],
					genericModels: [],
					relationshipModels: []
				};

				const dmType = findDocumentModelType("DM1", EMPTY_MODEL_GRAPH);

				expect(dmType).deep.equals({
					modelId: "DM1",
					relations: null,
					subTypes: null
				});
			});
		});

		describe("given a complete modelgraph", () => {
			const mockModelGraph: ModelGraph = {
				composeDocumentModels: [
					{
						modelId: "CDM1",
						displayLabels: [],
						rootDocumentModelId: "D1"
					}
				],
				documentModels: [
					{
						modelId: "D1",
						relations: ["relationD1"],
						subTypes: []
					},
					{
						modelId: "D2",
						relations: ["relationD2"],
						subTypes: []
					}
				],
				genericModels: [],
				relationshipModels: []
			};

			describe("Given models in store and their scopes match with the given activity", () => {
				describe("and a reference to a DM", () => {
					test("returns its matching dmType if it exists", () => {
						const dmType = findDocumentModelType("D2", mockModelGraph);

						expect(dmType).deep.equals({
							modelId: "D2",
							relations: ["relationD2"],
							subTypes: []
						});
					});

					test("returns just the reference as a dmType otherwise", () => {
						const dmType = findDocumentModelType("notInGraphDM", mockModelGraph);

						expect(dmType).deep.equals({
							modelId: "notInGraphDM",
							relations: null,
							subTypes: null
						});
					});
				});

				describe("and a reference to a CDM", () => {
					test("returns its root document model when both are found", () => {
						const dmType = findDocumentModelType("CDM1", mockModelGraph);

						expect(dmType).deep.equals({
							modelId: "D1",
							relations: ["relationD1"],
							subTypes: []
						});
					});

					test("returns just the reference as a dmType otherwise", () => {
						const dmType = findDocumentModelType("notInGraphCDM", mockModelGraph);

						expect(dmType).deep.equals({
							modelId: "notInGraphCDM",
							relations: null,
							subTypes: null
						});
					});
				});
			});
		});
	});
});
