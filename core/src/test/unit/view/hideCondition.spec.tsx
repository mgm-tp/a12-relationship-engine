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

import React from "react";

import { render } from "@testing-library/react";
import { vi, test, expect, describe, afterEach, beforeEach } from "vitest";

import { ViewViews } from "@com.mgmtp.a12.client/client-core";
import { Enablements, DefaultFormModelMap } from "@com.mgmtp.a12.formengine/formengine-core";

import { DetachedRepeat, CustomScreenElement } from "../../../view/index.js";
import { RelationshipEngineContextProvider } from "../../../view/internal/context/RelationshipEngineContext.js";
import { DefaultWidgetMap, DefaultComponentMap } from "../../../view/internal/default.js";
import * as shared from "../../../view/internal/shared.js";
import { TestWrapper } from "../../utils/rtl/testWrapper.js";

// Spies rather than vi.mock: a hoisted module mock does not apply when another test file has
// already loaded the module into the shared registry (vitest runs with isolate: false).
const formModelMap = DefaultFormModelMap as never as Record<string, { component: () => React.ReactNode }>;

const mockUiModel = {
	header: { id: "test-ui-model" },
	content: { component: { componentType: "DropDownSelection" } }
} as never;

const mockModelElement = {
	id: "test-element-id",
	annotations: [{ name: "a12-relationship-ui-model-reference", value: "test-ui-model" }]
} as never;
const mockState = {} as never;
const mockProps = {
	modelElement: mockModelElement as never,
	config: {
		renderOptions: { state: mockState },
		parentPath: []
	} as never
};

function renderInEngine(element: React.ReactNode, activityId?: string) {
	return render(
		<TestWrapper>
			<ViewViews.ActivityContext.Provider value={(activityId ? { activityId } : null) as never}>
				<RelationshipEngineContextProvider componentMap={DefaultComponentMap} widgetMap={DefaultWidgetMap}>
					{element}
				</RelationshipEngineContextProvider>
			</ViewViews.ActivityContext.Provider>
		</TestWrapper>
	);
}

function stubFeDefault(elementName: string, marker: string) {
	vi.spyOn(formModelMap[elementName]!, "component").mockImplementation(function FeDefault() {
		return <div data-fe-default={marker} />;
	});
}

describe("CustomScreenElement hide condition", () => {
	let mockIsHidden: ReturnType<typeof vi.spyOn>;
	let mockUseBinding: ReturnType<typeof vi.spyOn>;

	beforeEach(() => {
		mockIsHidden = vi.spyOn(Enablements, "isHidden");
		mockUseBinding = vi.spyOn(shared, "useRelationshipUiModel").mockReturnValue(undefined);
		stubFeDefault("CustomScreenElement", "custom-screen-element");
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	test("returns null when hide condition matches", () => {
		mockIsHidden.mockReturnValue(true);
		mockUseBinding.mockReturnValue(mockUiModel);

		const { container } = renderInEngine(<CustomScreenElement {...mockProps} />);

		expect(container.firstChild).toBeNull();
		expect(mockIsHidden).toHaveBeenCalledWith({
			formModelElement: mockModelElement,
			dataContext: [],
			state: mockState
		});
	});

	test("renders FE default when not hidden and no binding", () => {
		mockIsHidden.mockReturnValue(false);

		const { container } = renderInEngine(<CustomScreenElement {...mockProps} />);

		expect(container.querySelector('[data-fe-default="custom-screen-element"]')).not.toBeNull();
	});

	test("isHidden called with empty dataContext (root level)", () => {
		mockIsHidden.mockReturnValue(false);
		mockUseBinding.mockReturnValue(mockUiModel);

		renderInEngine(<CustomScreenElement {...mockProps} />);

		expect(mockIsHidden).toHaveBeenCalledWith(expect.objectContaining({ dataContext: [] }));
	});
});

describe("DetachedRepeat hide condition", () => {
	let mockIsHidden: ReturnType<typeof vi.spyOn>;
	let mockUseBinding: ReturnType<typeof vi.spyOn>;

	beforeEach(() => {
		mockIsHidden = vi.spyOn(Enablements, "isHidden");
		mockUseBinding = vi.spyOn(shared, "useRelationshipUiModel").mockReturnValue(undefined);
		stubFeDefault("DetachedRepeat", "detached-repeat");
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	test("returns null when hide condition matches", () => {
		mockIsHidden.mockReturnValue(true);
		mockUseBinding.mockReturnValue(mockUiModel);

		const { container } = renderInEngine(<DetachedRepeat {...mockProps} />);

		expect(container.firstChild).toBeNull();
		expect(mockIsHidden).toHaveBeenCalledWith({
			formModelElement: mockModelElement,
			dataContext: [],
			state: mockState
		});
	});

	test("renders FE default when not hidden and no binding", () => {
		mockIsHidden.mockReturnValue(false);

		const { container } = renderInEngine(<DetachedRepeat {...mockProps} />);

		expect(container.querySelector('[data-fe-default="detached-repeat"]')).not.toBeNull();
	});
});
