// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { resolveSubtreeTarget } from "./resolveSubtreeTarget.js";

function modelGraphWithCdms(composeDocumentModels: ModelGraph.ComposeDocumentModel[]): ModelGraph {
	return { documentModels: [], composeDocumentModels, relationshipModels: [] };
}

describe("resolveSubtreeTarget", () => {
	test("leg 1: name is a CDM's own modelId -> resolves to itself", () => {
		const modelGraph = modelGraphWithCdms([{ modelId: "ContractCDM", rootDocumentModelId: "Contract-document" }]);

		expect(resolveSubtreeTarget(modelGraph, "ContractCDM")).toEqual({
			targetDocumentModel: "ContractCDM",
			isCdm: true
		});
	});

	// A live showcase path: CoInsurer's `contract` participant resolves to ContractCDM's rootDocumentModelId, not its modelId.
	test("leg 2: participant resolves to a CDM's root document model -> normalises to the CDM id and pulls the CDM subtree", () => {
		const modelGraph = modelGraphWithCdms([{ modelId: "ContractCDM", rootDocumentModelId: "Contract-document" }]);

		expect(resolveSubtreeTarget(modelGraph, "Contract-document")).toEqual({
			targetDocumentModel: "ContractCDM",
			isCdm: true
		});
	});

	test("no CDM match -> flat document projection (the A12RE-297 fix itself)", () => {
		const modelGraph = modelGraphWithCdms([{ modelId: "ContractCDM", rootDocumentModelId: "Contract-document" }]);

		expect(resolveSubtreeTarget(modelGraph, "Category-document")).toEqual({
			targetDocumentModel: "Category-document",
			isCdm: false
		});
	});

	// Merges the undefined-modelGraph and empty-composeDocumentModels cases, which produce the same outcome.
	test("no CDM data in the model graph (undefined or empty) -> flat document projection", () => {
		expect(resolveSubtreeTarget(undefined, "Category-document")).toEqual({
			targetDocumentModel: "Category-document",
			isCdm: false
		});
		expect(resolveSubtreeTarget(modelGraphWithCdms([]), "Category-document")).toEqual({
			targetDocumentModel: "Category-document",
			isCdm: false
		});
	});

	test("two CDMs sharing a rootDocumentModelId (NaturalPersonCDM / NaturalPersonCDMNoRepeatable) -> first wins", () => {
		const modelGraph = modelGraphWithCdms([
			{ modelId: "NaturalPersonCDM", rootDocumentModelId: "NaturalPerson-document" },
			{ modelId: "NaturalPersonCDMNoRepeatable", rootDocumentModelId: "NaturalPerson-document" }
		]);

		expect(resolveSubtreeTarget(modelGraph, "NaturalPerson-document")).toEqual({
			targetDocumentModel: "NaturalPersonCDM",
			isCdm: true
		});
	});
});
