// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { Provider } from "react-redux";

import { renderHook } from "@testing-library/react";
import { legacy_configureStore as configureStore } from "redux-mock-store";
import { vi, test, expect, describe, afterEach, beforeEach } from "vitest";

import { UiStateSelectors } from "../../../../store/index.js";

import { useEffectiveReadonly } from "./useEffectiveReadonly.js";

const ACTIVITY_ID = "readonly-hook-test-activity";

function renderUseEffectiveReadonly(readonly: boolean | undefined) {
	const store = configureStore()({ activities: {} });

	return renderHook(() => useEffectiveReadonly(ACTIVITY_ID, readonly), {
		wrapper: ({ children }) => <Provider store={store}>{children}</Provider>
	});
}

describe("useEffectiveReadonly", () => {
	let hasActiveChildActivitySpy: ReturnType<typeof vi.spyOn>;

	beforeEach(() => {
		hasActiveChildActivitySpy = vi.spyOn(UiStateSelectors, "hasActiveChildActivity");
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	test("returns true when the caller passes readonly=true, regardless of child Activity state", () => {
		hasActiveChildActivitySpy.mockReturnValue(() => false);

		const { result } = renderUseEffectiveReadonly(true);

		expect(result.current).toBe(true);
	});

	test("returns true when a child Activity is active, even if the caller passes readonly=false", () => {
		hasActiveChildActivitySpy.mockReturnValue(() => true);

		const { result } = renderUseEffectiveReadonly(false);

		expect(result.current).toBe(true);
		expect(hasActiveChildActivitySpy).toHaveBeenCalledWith(ACTIVITY_ID);
	});

	test("returns false when the caller passes undefined and there is no active child Activity", () => {
		hasActiveChildActivitySpy.mockReturnValue(() => false);

		const { result } = renderUseEffectiveReadonly(undefined);

		expect(result.current).toBe(false);
	});
});
