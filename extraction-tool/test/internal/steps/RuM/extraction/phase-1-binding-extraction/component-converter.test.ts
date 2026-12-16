// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { it, expect, describe } from "vitest";

import type { ComponentConfiguration } from "../../../../../../src/internal/steps/binding/binding-model.js";
import { convertComponents } from "../../../../../../src/internal/steps/RuM/extraction/phase-1-binding-extraction/component-converter.js";
import type {
	ComponentKind,
	ExtractionLogger,
	PipelineContext
} from "../../../../../../src/internal/steps/RuM/extraction/types.js";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const noopLogger: ExtractionLogger = { log: () => {}, info: () => {}, error: () => {} };

function makeLegacyComponent(name: string, overrides?: Record<string, unknown>): ComponentConfiguration {
	return {
		name,
		id: `test-${name.toLowerCase()}`,
		models: [{ name: "CandidateOverview", use: "candidate" }],
		...overrides
	} as ComponentConfiguration;
}

function createContext(overrides?: Record<string, unknown>): PipelineContext {
	return {
		formModel: {
			header: {
				id: "TestForm",
				modelType: "form",
				modelVersion: "1.0.0",
				modelReferences: [
					{ reference: "CandidateOverview", modelType: "overview", purpose: "overview" },
					{ reference: "SelectedOverview", modelType: "overview", purpose: "overview" },
					{ reference: "LinkForm", modelType: "form", purpose: "form" }
				],
				annotations: [],
				...(overrides?.header as Record<string, unknown> | undefined)
			}
		},
		formModelId: "TestForm",
		bindings: [],
		migrations: {
			pageSizeMigrations: [],
			rowActionMigrations: [],
			rowActivationMigrations: [],
			overviewLabelMigrations: []
		},
		keepModels: false,
		rolesAnnotations: [],
		logger: noopLogger
	};
}

// ---------------------------------------------------------------------------
// convertComponents
// ---------------------------------------------------------------------------

describe("convertComponents", () => {
	it("should build DualPaneSelection with availableItemsOverviewModel from candidate use", () => {
		const comp = makeLegacyComponent("DualPaneSelection", {
			models: [
				{ name: "CandidateOverview", use: "candidate" },
				{ name: "SelectedOverview", use: "link" }
			]
		});
		const kind: ComponentKind = {
			kind: "DualPaneSelection",
			component: comp,
			candidatePageSize: 25
		};
		const result = convertComponents(kind, createContext());

		expect(result.componentType).toBe("DualPaneSelection");
		expect(result.availableItemsOverviewModel).toBe("CandidateOverview");
		expect(result.selectedItemsOverviewModel).toBe("SelectedOverview");
	});

	it("should build DualPaneSelection with candidatePageSize", () => {
		const comp = makeLegacyComponent("DualPaneSelection", {
			models: [
				{ name: "CandidateOverview", use: "candidate" },
				{ name: "SelectedOverview", use: "link" }
			],
			candidatePageSize: 25
		});
		const kind: ComponentKind = {
			kind: "DualPaneSelection",
			component: comp,
			candidatePageSize: 25
		};
		const result = convertComponents(kind, createContext());

		expect(result.componentType).toBe("DualPaneSelection");
		expect(result.availableItemsOverviewModel).toBe("CandidateOverview");
	});

	it("should map link use + overview modelType to selectedItemsOverviewModel", () => {
		const comp = makeLegacyComponent("DualPaneSelection", {
			models: [
				{ name: "CandidateOverview", use: "candidate" },
				{ name: "SelectedOverview", use: "link" }
			]
		});
		const kind: ComponentKind = {
			kind: "DualPaneSelection",
			component: comp
		};
		const result = convertComponents(kind, createContext());

		expect(result.selectedItemsOverviewModel).toBe("SelectedOverview");
	});

	it("should map link use + form modelType to linkFormModel", () => {
		const comp = makeLegacyComponent("DualPaneSelection", {
			models: [
				{ name: "CandidateOverview", use: "candidate" },
				{ name: "LinkForm", use: "link" }
			]
		});
		const kind: ComponentKind = {
			kind: "DualPaneSelection",
			component: comp
		};
		const context = createContext();
		// Make LinkForm have form modelType
		const header = (context.formModel as Record<string, unknown>).header as Record<string, unknown>;
		header.modelReferences = [
			{ reference: "CandidateOverview", modelType: "overview", purpose: "overview" },
			{ reference: "LinkForm", modelType: "form", purpose: "form" }
		];
		const result = convertComponents(kind, context);

		expect(result.linkFormModel).toBe("LinkForm");
		expect(result.selectedItemsOverviewModel).toBeUndefined();
	});

	it("should build TableList component with linkPageSize", () => {
		const comp = makeLegacyComponent("TableList", {
			models: [{ name: "SelectedOverview", use: "link" }],
			linkPageSize: 10
		});
		const kind: ComponentKind = {
			kind: "TableList",
			component: comp,
			linkPageSize: 10
		};
		const result = convertComponents(kind, createContext());

		expect(result.componentType).toBe("TableList");
		expect(result.selectedItemsOverviewModel).toBe("SelectedOverview");
	});

	it("should build TableList with editConfiguration when dualPaneComponent is present", () => {
		const comp = makeLegacyComponent("TableList", {
			models: [{ name: "SelectedOverview", use: "link" }]
		});
		const dualPane = makeLegacyComponent("DualPaneSelection", {
			models: [
				{ name: "CandidateOverview", use: "candidate" },
				{ name: "SelectedOverview", use: "link" }
			]
		});
		const kind: ComponentKind = {
			kind: "TableList",
			component: comp,
			dualPaneComponent: dualPane
		};
		const result = convertComponents(kind, createContext());

		expect(result.componentType).toBe("TableList");
		expect(result.editConfiguration).toBeDefined();
		expect(result.editConfiguration?.availableItemsOverviewModel).toBe("CandidateOverview");
		expect(result.editConfiguration?.selectedItemsOverviewModel).toBe("SelectedOverview");
	});

	it("should build TableList without editConfiguration when no dualPaneComponent", () => {
		const comp = makeLegacyComponent("TableList", {
			models: [{ name: "SelectedOverview", use: "link" }]
		});
		const kind: ComponentKind = {
			kind: "TableList",
			component: comp
		};
		const result = convertComponents(kind, createContext());

		expect(result.componentType).toBe("TableList");
		expect(result.editConfiguration).toBeUndefined();
	});

	it("should build DropDownSelection with candidatePageSize", () => {
		const comp = makeLegacyComponent("DropDownSelection", {
			models: [{ name: "CandidateOverview", use: "candidate" }],
			candidatePageSize: 50
		});
		const kind: ComponentKind = {
			kind: "DropDownSelection",
			component: comp,
			candidatePageSize: 50
		};
		const result = convertComponents(kind, createContext());

		expect(result.componentType).toBe("DropDownSelection");
		expect(result.availableItemsOverviewModel).toBe("CandidateOverview");
	});

	it("should not emit pane-label fields even when DualPane props contain pane labels", () => {
		const comp = makeLegacyComponent("DualPaneSelection", {
			models: [
				{ name: "CandidateOverview", use: "candidate" },
				{ name: "SelectedOverview", use: "link" }
			],
			props: {
				availableItemsTable: {
					label: [{ locale: "en", text: "Available Items" }]
				},
				selectedItemsTable: {
					label: [{ locale: "en", text: "Selected Items" }]
				}
			}
		});
		const kind: ComponentKind = {
			kind: "DualPaneSelection",
			component: comp
		};
		const result = convertComponents(kind, createContext());

		expect(result).not.toHaveProperty("availableItemsLabel");
		expect(result).not.toHaveProperty("selectedItemsLabel");
	});
});
