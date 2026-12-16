// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { it, vi, expect, describe } from "vitest";

import { RUM_VERSION } from "../../../../../../src/internal/steps/RuM/extraction/constants.js";
import type { FinalRuM } from "../../../../../../src/internal/steps/RuM/extraction/phase-2-binding-enrichment/types.js";
import { decorateOverviews } from "../../../../../../src/internal/steps/RuM/extraction/phase-4-overview-decoration/index.js";
import type {
	OverviewDecorationState,
	OverviewDecorationContext
} from "../../../../../../src/internal/steps/RuM/extraction/phase-4-overview-decoration/types.js";

function createPipelineContext(): OverviewDecorationContext {
	return {
		overviewContextMap: new Map(),
		pageSizeMigrations: [],
		rowActionMigrations: [],
		rowActivationMigrations: [],
		overviewLabelMigrations: [],
		cloneMap: new Map(),
		multiContextRemap: new Map(),
		tableListDirectSelectedOverviewIds: new Set(),
		candidatePageSizeMap: new Map(),
		isCdm: false
	};
}

function createState(): OverviewDecorationState {
	return {
		put: vi.fn(),
		draftOM: vi.fn(),
		draftRuM: vi.fn(),
		get: vi.fn(),
		has: vi.fn(() => false)
	};
}

function createFinalRuM(
	rumId: string,
	selectedOverviewId: string,
	componentType: "DualPaneSelection" | "TableList",
	label?: Array<{ locale: string; text: string }>
): FinalRuM {
	return {
		rumModel: {
			header: {
				id: rumId,
				modelType: "relationship-ui" as const,
				modelVersion: RUM_VERSION,
				...(label !== undefined ? { labels: label } : {})
			},
			content: {
				relationshipName: "TestRelation",
				targetRole: "test",
				component: {
					componentType,
					selectedItemsOverviewModel: selectedOverviewId,
					...(componentType === "TableList"
						? {
								availableItemsOverviewModel: `${selectedOverviewId}-candidate`,
								editConfiguration: {
									availableItemsOverviewModel: `${selectedOverviewId}-candidate`,
									selectedItemsOverviewModel: `${selectedOverviewId}-edit`
								}
							}
						: {})
				}
			}
		},
		additionalQueryModels: [],
		bindingName: `binding-${rumId}`,
		elementId: `${rumId}-element`,
		relationshipName: "TestRelation",
		targetRole: "test"
	};
}

describe("decorateOverviews conflict-removal cleanup", () => {
	it("does not require label transfer helpers and keeps finalRuMs unchanged", () => {
		const finalRuMs = [
			createFinalRuM("rum-1", "Links-overview", "DualPaneSelection"),
			createFinalRuM("rum-2", "Links-overview", "TableList")
		];
		const state = createState();

		decorateOverviews(createPipelineContext(), state, finalRuMs);

		expect(finalRuMs[0]!.rumModel.content.component?.selectedItemsOverviewModel).toBe("Links-overview");
		expect(finalRuMs[1]!.rumModel.content.component?.selectedItemsOverviewModel).toBe("Links-overview");
		expect(state.draftRuM).not.toHaveBeenCalled();
		expect(state.draftOM).not.toHaveBeenCalled();
	});

	it("does not throw with overlapping selected overview ids", () => {
		const finalRuMs = [
			createFinalRuM("rum-1", "Shared-overview", "DualPaneSelection"),
			createFinalRuM("rum-2", "Shared-overview", "TableList")
		];
		const context = createPipelineContext();
		const state = createState();

		expect(() => {
			decorateOverviews(context, state, finalRuMs);
		}).not.toThrow();
	});

	it("does not alter overview labels when no overview migrations are configured", () => {
		const finalRuM = createFinalRuM("rum-1", "Candidates-overview", "TableList", [{ locale: "en", text: "Original" }]);
		const state = createState();
		const context = createPipelineContext();

		decorateOverviews(context, state, [finalRuM]);

		expect(finalRuM.rumModel.header.labels).toEqual([{ locale: "en", text: "Original" }]);
	});
});
