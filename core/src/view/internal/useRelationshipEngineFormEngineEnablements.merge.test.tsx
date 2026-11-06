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

describe("useRelationshipEngineFormEngineEnablements merge", () => {
	let hasActiveChildActivitySpy: MockInstance<typeof UiStateSelectors.hasActiveChildActivity>;
	let modelsSpy: MockInstance<typeof FormEngineSelectors.models>;

	beforeEach(() => {
		({ hasActiveChildActivitySpy, modelsSpy } = spyOnEnablementSelectors());
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	test("disables every derived EVENT button name when a child Activity is active", () => {
		hasActiveChildActivitySpy.mockReturnValue(() => true);
		modelsSpy.mockReturnValue(() => models(formModelWithEventButtons(["save", "cancel"])));

		const { result } = renderUseFormEngineEnablements(undefined);

		expect(result.current).toEqual({ byButtonName: { save: { disabled: true }, cancel: { disabled: true } } });
	});

	test("preserves sibling fields of a pre-existing entry for a derived name, only adding disabled", () => {
		hasActiveChildActivitySpy.mockReturnValue(() => true);
		modelsSpy.mockReturnValue(() => models(formModelWithEventButtons(["save"])));
		const base: Enablements = { byButtonName: { save: { hidden: true } } };

		const { result } = renderUseFormEngineEnablements(base);

		expect(result.current).toEqual({ byButtonName: { save: { hidden: true, disabled: true } } });
	});

	test("passes through entries for non-derived names untouched", () => {
		hasActiveChildActivitySpy.mockReturnValue(() => true);
		modelsSpy.mockReturnValue(() => models(formModelWithEventButtons(["save"])));
		const base: Enablements = { byButtonName: { otherButton: { hidden: true } } };

		const { result } = renderUseFormEngineEnablements(base);

		expect(result.current).toEqual({ byButtonName: { otherButton: { hidden: true }, save: { disabled: true } } });
	});

	test("gating wins over a pre-existing disabled=false for a derived name", () => {
		hasActiveChildActivitySpy.mockReturnValue(() => true);
		modelsSpy.mockReturnValue(() => models(formModelWithEventButtons(["save"])));
		const base: Enablements = { byButtonName: { save: { disabled: false } } };

		const { result } = renderUseFormEngineEnablements(base);

		expect(result.current).toEqual({ byButtonName: { save: { disabled: true } } });
	});

	test("does not mutate base", () => {
		hasActiveChildActivitySpy.mockReturnValue(() => true);
		modelsSpy.mockReturnValue(() => models(formModelWithEventButtons(["save"])));
		const base: Enablements = { byButtonName: { save: { hidden: true } } };

		renderUseFormEngineEnablements(base);

		expect(base).toEqual({ byButtonName: { save: { hidden: true } } });
	});

	test("preserves byRow untouched on the active path alongside the merged byButtonName", () => {
		hasActiveChildActivitySpy.mockReturnValue(() => true);
		modelsSpy.mockReturnValue(() => models(formModelWithEventButtons(["save"])));
		const byRow: NonNullable<Enablements>["byRow"] = { repeat1: { add: { "0": { disabled: true } } } };
		const base: Enablements = { byRow };

		const { result } = renderUseFormEngineEnablements(base);

		expect(result.current?.byRow).toBe(byRow);
		expect(result.current?.byButtonName).toEqual({ save: { disabled: true } });
	});
});
