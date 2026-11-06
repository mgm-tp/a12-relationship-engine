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

import type { MockInstance } from "vitest";
import { vi, test, expect, describe, afterEach, beforeEach } from "vitest";

import type { FormEngineSelectors } from "@com.mgmtp.a12.formengine/formengine-core";

import type { UiStateSelectors } from "../../store/index.js";

import {
	type Enablements,
	formModelWithEventButtons,
	models,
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
		modelsSpy.mockReturnValue(() => models(formModelWithEventButtons(["save"])));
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
		modelsSpy.mockReturnValue(() => models(formModelWithEventButtons([])));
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
