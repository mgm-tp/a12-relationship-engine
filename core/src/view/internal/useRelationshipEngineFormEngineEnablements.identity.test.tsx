// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { MockInstance } from "vitest";
import { vi, test, expect, describe, afterEach, beforeEach } from "vitest";

import type { FormEngineSelectors } from "@com.mgmtp.a12.formengine/formengine-core";

import type { UiStateSelectors } from "../../store/index.js";

import {
	type Enablements,
	formModelWithEventButtons,
	models,
	fixedModels,
	renderUseFormEngineEnablements,
	spyOnEnablementSelectors
} from "./useRelationshipEngineFormEngineEnablements.test-helpers.js";

describe("useRelationshipEngineFormEngineEnablements identity", () => {
	let hasActiveChildActivitySpy: MockInstance<typeof UiStateSelectors.hasActiveChildActivity>;
	let modelsSpy: MockInstance<typeof FormEngineSelectors.models>;

	beforeEach(() => {
		({ hasActiveChildActivitySpy, modelsSpy } = spyOnEnablementSelectors());
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	test("returns base by identity when no child Activity is active", () => {
		hasActiveChildActivitySpy.mockReturnValue(() => false);
		modelsSpy.mockReturnValue(fixedModels(formModelWithEventButtons(["save"])));
		const base: Enablements = { byButtonName: { save: { hidden: true } } };

		const { result } = renderUseFormEngineEnablements(base);

		expect(result.current).toBe(base);
	});

	test("returns base by identity when models are not loaded, even with a child Activity active", () => {
		hasActiveChildActivitySpy.mockReturnValue(() => true);
		modelsSpy.mockReturnValue(() => undefined);
		const base: Enablements = { byButtonName: { save: { hidden: true } } };

		const { result } = renderUseFormEngineEnablements(base);

		expect(result.current).toBe(base);
	});

	test("returns base by identity when a child Activity is active but the form model has no EVENT buttons", () => {
		hasActiveChildActivitySpy.mockReturnValue(() => true);
		modelsSpy.mockReturnValue(fixedModels(formModelWithEventButtons([])));
		const base: Enablements = { byButtonName: { save: { hidden: true } } };

		const { result } = renderUseFormEngineEnablements(base);

		expect(result.current).toBe(base);
	});

	test("keeps the same reference across re-renders with unchanged inputs on the inactive path", () => {
		const stableModels = models(formModelWithEventButtons(["save"]));
		hasActiveChildActivitySpy.mockReturnValue(() => false);
		modelsSpy.mockReturnValue(() => stableModels);
		const base: Enablements = { byButtonName: { save: { hidden: true } } };

		const { result, rerender } = renderUseFormEngineEnablements(base);
		const firstResult = result.current;
		rerender();

		expect(result.current).toBe(firstResult);
	});

	test("keeps the same reference across re-renders with unchanged inputs on the active path", () => {
		const stableModels = models(formModelWithEventButtons(["save"]));
		hasActiveChildActivitySpy.mockReturnValue(() => true);
		modelsSpy.mockReturnValue(() => stableModels);

		const { result, rerender } = renderUseFormEngineEnablements(undefined);
		const firstResult = result.current;
		rerender();

		expect(result.current).toBe(firstResult);
	});
});
