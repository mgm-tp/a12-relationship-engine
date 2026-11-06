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

// Covers: Screen wiring of UiStateSelectors.hasActiveChildActivity into withChildActivityReadonly.
// Kept self-contained (no import from src/test/** helpers): that tree is excluded from
// core/tsconfig.json ("exclude": ["src/test"]), so a colocated new-arch test importing from it
// fails `tsc -b` with TS6307, even though it resolves fine at Vitest-run time.

import type React from "react";
import { Provider } from "react-redux";

import { render } from "@testing-library/react";
import { legacy_configureStore as configureStore } from "redux-mock-store";
import { vi, test, expect, describe, afterEach, beforeEach } from "vitest";

import { ViewViews } from "@com.mgmtp.a12.client/client-core";
import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import { type FormModelMap, DefaultFormModelMap } from "@com.mgmtp.a12.formengine/formengine-core";

import { UiStateSelectors } from "../../store/index.js";

import { Screen } from "./Screen.js";

type ScreenProps = FormModelMap.FormModelComponentProps<FormModel.Screen>;

const ACTIVITY_ID = "screen-test-activity";

function screenProps(): ScreenProps {
	return {
		config: {
			renderOptions: {
				state: { ui: { readonly: false } }
			},
			parentPath: "root.parentPath"
		},
		modelElement: { id: "screen-1", name: "screen" }
	} as unknown as ScreenProps;
}

function renderScreen(props: ScreenProps) {
	const store = configureStore()({ activities: {} });

	return render(
		<Provider store={store}>
			<ViewViews.ActivityContext.Provider value={{ activityId: ACTIVITY_ID } as never}>
				<Screen {...props} />
			</ViewViews.ActivityContext.Provider>
		</Provider>
	);
}

function renderScreenWithoutActivityContext(props: ScreenProps) {
	const store = configureStore()({ activities: {} });

	return render(
		<Provider store={store}>
			<Screen {...props} />
		</Provider>
	);
}

describe("Screen readonly wiring for an active child Activity", () => {
	let capturedProps: ScreenProps | undefined;
	let hasActiveChildActivitySpy: ReturnType<typeof vi.spyOn>;

	beforeEach(() => {
		capturedProps = undefined;
		// `FormModelMapEntry.component` is `readonly`, which vi.spyOn's typings reject on a
		// settable-property basis — cast to a mutable shape purely to spy on it.
		const screenEntry = DefaultFormModelMap.Screen as unknown as { component: (props: ScreenProps) => React.ReactNode };
		vi.spyOn(screenEntry, "component").mockImplementation((props) => {
			capturedProps = props;

			return <div data-role="default-screen-stub" />;
		});
		hasActiveChildActivitySpy = vi.spyOn(UiStateSelectors, "hasActiveChildActivity");
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	test("forces readonly true on the default Screen when a child activity is active", () => {
		hasActiveChildActivitySpy.mockReturnValue(() => true);
		const props = screenProps();

		renderScreen(props);

		expect(capturedProps).not.toBe(props);
		expect(capturedProps?.config.renderOptions.state.ui.readonly).toBe(true);
		expect(hasActiveChildActivitySpy).toHaveBeenCalledWith(ACTIVITY_ID);
	});

	test("passes the original props through when there is no active child activity", () => {
		hasActiveChildActivitySpy.mockReturnValue(() => false);
		const props = screenProps();

		renderScreen(props);

		// Screen.tsx spreads `{...screenProps}` into JSX, which always produces a fresh props
		// object regardless of override — so identity can't be asserted here (unlike the pure
		// withChildActivityReadonly.test.ts unit test). Deep equality is the reachable guarantee.
		expect(capturedProps).toEqual(props);
		expect(capturedProps?.config.renderOptions.state.ui.readonly).toBe(false);
		expect(hasActiveChildActivitySpy).toHaveBeenCalledWith(ACTIVITY_ID);
	});

	test("resolves to false without calling the selector when there is no ActivityContext", () => {
		const props = screenProps();

		renderScreenWithoutActivityContext(props);

		expect(capturedProps).toEqual(props);
		expect(capturedProps?.config.renderOptions.state.ui.readonly).toBe(false);
		expect(hasActiveChildActivitySpy).not.toHaveBeenCalled();
	});
});
