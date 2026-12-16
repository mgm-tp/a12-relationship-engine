// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { it, expect, describe } from "vitest";

import { ModelNotFoundError } from "../../../../../../src/internal/steps/RuM/extraction/model-not-found-error.js";
import {
	resolveSourceContextFromRelationship,
	getQueryBackedOverviewTargetDocumentModelId
} from "../../../../../../src/internal/steps/RuM/extraction/phase-3-overview-structure/relationship-content-resolver.js";
import type { OverviewModel } from "../../../../../../src/models/overview-model.js";

function createOverview(queryReference?: string): OverviewModel {
	return {
		header: {
			id: "Address-overview",
			modelType: "overview",
			modelVersion: "0.1.0",
			annotations: [],
			modelReferences:
				queryReference === undefined
					? []
					: [{ purpose: "query-model-for-overview", modelType: "query", reference: queryReference }]
		},
		content: {
			configuration: { enableFilter: false },
			columns: [],
			rowActionGroup: {}
		}
	} as OverviewModel;
}

function createRelationshipModel(
	entityCharacteristics: ReadonlyArray<{ role: string; documentModel: string }>
): object {
	return {
		header: {
			id: "PostAddress",
			modelType: "relationship",
			modelVersion: "0.1.0"
		},
		content: {
			duplicatesAllowed: false,
			entityCharacteristics: entityCharacteristics.map((characteristic) => ({
				...characteristic,
				ordered: false,
				linkConstraints: {
					multiplicity: {
						unbounded: true
					}
				}
			}))
		}
	};
}

describe("relationship-content-resolver", () => {
	it("resolves a query-backed overview target document model from canonical targetDocumentModel", () => {
		const overview = createOverview("Address-overview-query");
		const resolveModel = (modelId: string): object | undefined =>
			modelId === "Address-overview-query"
				? {
						header: { id: modelId, modelType: "query", modelVersion: "0.1.0" },
						content: { targetDocumentModel: "Address-document", links: [] }
					}
				: undefined;

		expect(getQueryBackedOverviewTargetDocumentModelId(overview, resolveModel)).toBe("Address-document");
	});

	it("does not treat entityModelId-only query content as a query-backed overview target source", () => {
		const overview = createOverview("legacy-query");
		const resolveModel = (modelId: string): object | undefined =>
			modelId === "legacy-query"
				? {
						header: { id: modelId, modelType: "query", modelVersion: "0.1.0" },
						content: { entityModelId: "Legacy-document", constraints: [], pageSize: 50 }
					}
				: undefined;

		expect(getQueryBackedOverviewTargetDocumentModelId(overview, resolveModel)).toBeUndefined();
	});

	it("returns the source role only when exactly one relationship role differs from the target role", () => {
		const resolveModel = (modelId: string): object | undefined =>
			modelId === "PostAddress"
				? createRelationshipModel([
						{ role: "address", documentModel: "Address-document" },
						{ role: "businessPartner", documentModel: "BusinessPartner-document" }
					])
				: undefined;

		expect(resolveSourceContextFromRelationship(resolveModel, "PostAddress", "address")).toEqual({
			sourceRole: "businessPartner",
			sourceDocumentModelId: "BusinessPartner-document"
		});
	});

	it("treats multiple non-target roles as ambiguous and returns undefined", () => {
		const resolveModel = (modelId: string): object | undefined =>
			modelId === "TriRelationship"
				? createRelationshipModel([
						{ role: "target", documentModel: "Target-document" },
						{ role: "sourceA", documentModel: "SourceA-document" },
						{ role: "sourceB", documentModel: "SourceB-document" }
					])
				: undefined;

		expect(resolveSourceContextFromRelationship(resolveModel, "TriRelationship", "target")).toBeUndefined();
	});

	it("throws ModelNotFoundError when relationship model is missing", () => {
		const resolveModel = (_modelId: string): object | undefined => undefined;

		expect(() => resolveSourceContextFromRelationship(resolveModel, "MissingRelationship", "target")).toThrow(
			ModelNotFoundError
		);
		expect(() => resolveSourceContextFromRelationship(resolveModel, "MissingRelationship", "target")).toThrow(
			"Model not found: MissingRelationship"
		);
	});

	it("throws ModelNotFoundError when resolved model is not a relationship model", () => {
		const nonRelationshipModel = {
			header: { id: "WrongType", modelType: "overview", modelVersion: "0.1.0" },
			content: { columns: [] }
		};
		const resolveModel = (_modelId: string): object => nonRelationshipModel;

		expect(() => resolveSourceContextFromRelationship(resolveModel, "WrongType", "target")).toThrow(ModelNotFoundError);
		expect(() => resolveSourceContextFromRelationship(resolveModel, "WrongType", "target")).toThrow(
			"Model not found: WrongType"
		);
	});
});
