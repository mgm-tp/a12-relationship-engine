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
