// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { it, expect, describe } from "vitest";

import type { WorkspaceModel } from "@com.mgmtp.a12.migrationtool/migrationtool-core/types";

import { FORM_MODEL_VERSION } from "../../../../../../src/internal/steps/RuM/extraction/constants.js";
import { buildGlobalCandidatePageSizeMap } from "../../../../../../src/internal/steps/RuM/extraction/phase-3-overview-structure/global-page-size-map.js";

interface BindingEntry {
	readonly type: string;
	readonly elementId?: string;
	readonly details?: {
		readonly metaInformation?: {
			readonly version?: string;
		};
		readonly name?: string;
		readonly relationshipName?: string;
		readonly targetRole?: string;
		readonly components?: ReadonlyArray<{
			readonly candidatePageSize?: number;
			readonly models?: ReadonlyArray<{ readonly use: string; readonly name: string }>;
		}>;
	};
}

describe("buildGlobalCandidatePageSizeMap", () => {
	it("uses the maximum candidate page size across forms for the same overview", () => {
		const result = buildGlobalCandidatePageSizeMap([
			createForm("form-a", [createRelationshipBinding("BundleProduct", "ProductCandidates-overview", 10)]),
			createForm("form-b", [createRelationshipBinding("ProductCategory", "ProductCandidates-overview", 50)])
		]);

		expect(result.get("ProductCandidates-overview")).toBe(50);
	});

	it("returns an empty map for forms without bindingConfiguration", () => {
		const result = buildGlobalCandidatePageSizeMap([
			{
				header: {
					id: "form-a",
					modelType: "form",
					modelVersion: FORM_MODEL_VERSION
				},
				path: "form-a.json"
			}
		]);

		expect(result.size).toBe(0);
	});

	it("skips malformed JSON in one form and still processes other forms", () => {
		const result = buildGlobalCandidatePageSizeMap([
			createFormWithAnnotation("form-a", "not valid json"),
			createForm("form-b", [createRelationshipBinding("BundleProduct", "ProductCandidates-overview", 25)])
		]);

		expect(result.get("ProductCandidates-overview")).toBe(25);
		expect(result.size).toBe(1);
	});
});

function createForm(id: string, bindings: ReadonlyArray<BindingEntry>): WorkspaceModel {
	return createFormWithAnnotation(id, JSON.stringify(bindings));
}

function createFormWithAnnotation(id: string, value: string): WorkspaceModel {
	return {
		header: {
			id,
			modelType: "form",
			modelVersion: FORM_MODEL_VERSION,
			annotations: [{ name: "bindingConfiguration", value }]
		},
		path: `${id}.json`
	};
}

function createRelationshipBinding(
	relationshipName: string,
	overviewId: string,
	candidatePageSize: number
): BindingEntry {
	return {
		type: "relationship",
		elementId: `${relationshipName}-binding`,
		details: {
			metaInformation: { version: "1.0.0" },
			name: `${relationshipName} Binding`,
			relationshipName,
			targetRole: "target",
			components: [
				{
					candidatePageSize,
					models: [{ use: "candidate", name: overviewId }]
				}
			]
		}
	};
}
