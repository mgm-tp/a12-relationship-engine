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
	fixedModels,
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
		modelsSpy.mockReturnValue(fixedModels(formModelWithEventButtons(["save", "cancel"])));

		const { result } = renderUseFormEngineEnablements(undefined);

		expect(result.current).toEqual({ byButtonName: { save: { disabled: true }, cancel: { disabled: true } } });
	});

	test("preserves sibling fields of a pre-existing entry for a derived name, only adding disabled", () => {
		hasActiveChildActivitySpy.mockReturnValue(() => true);
		modelsSpy.mockReturnValue(fixedModels(formModelWithEventButtons(["save"])));
		const base: Enablements = { byButtonName: { save: { hidden: true } } };

		const { result } = renderUseFormEngineEnablements(base);

		expect(result.current).toEqual({ byButtonName: { save: { hidden: true, disabled: true } } });
	});

	test("passes through entries for non-derived names untouched", () => {
		hasActiveChildActivitySpy.mockReturnValue(() => true);
		modelsSpy.mockReturnValue(fixedModels(formModelWithEventButtons(["save"])));
		const base: Enablements = { byButtonName: { otherButton: { hidden: true } } };

		const { result } = renderUseFormEngineEnablements(base);

		expect(result.current).toEqual({ byButtonName: { otherButton: { hidden: true }, save: { disabled: true } } });
	});

	test("gating wins over a pre-existing disabled=false for a derived name", () => {
		hasActiveChildActivitySpy.mockReturnValue(() => true);
		modelsSpy.mockReturnValue(fixedModels(formModelWithEventButtons(["save"])));
		const base: Enablements = { byButtonName: { save: { disabled: false } } };

		const { result } = renderUseFormEngineEnablements(base);

		expect(result.current).toEqual({ byButtonName: { save: { disabled: true } } });
	});

	test("does not mutate base", () => {
		hasActiveChildActivitySpy.mockReturnValue(() => true);
		modelsSpy.mockReturnValue(fixedModels(formModelWithEventButtons(["save"])));
		const base: Enablements = { byButtonName: { save: { hidden: true } } };

		renderUseFormEngineEnablements(base);

		expect(base).toEqual({ byButtonName: { save: { hidden: true } } });
	});

	test("preserves byRow untouched on the active path alongside the merged byButtonName", () => {
		hasActiveChildActivitySpy.mockReturnValue(() => true);
		modelsSpy.mockReturnValue(fixedModels(formModelWithEventButtons(["save"])));
		const byRow: NonNullable<Enablements>["byRow"] = { repeat1: { add: { "0": { disabled: true } } } };
		const base: Enablements = { byRow };

		const { result } = renderUseFormEngineEnablements(base);

		expect(result.current?.byRow).toBe(byRow);
		expect(result.current?.byButtonName).toEqual({ save: { disabled: true } });
	});
});
