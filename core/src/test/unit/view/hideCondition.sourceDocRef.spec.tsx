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
import { Enablements } from "@com.mgmtp.a12.formengine/formengine-core";

import { serializeInstanceId, RelationshipEngineDataHolder } from "../../../store/index.js";
import { CustomScreenElement } from "../../../view/index.js";
import { RelationshipEngineContextProvider } from "../../../view/internal/context/RelationshipEngineContext.js";
import { DefaultWidgetMap, DefaultComponentMap } from "../../../view/internal/default.js";
import * as shared from "../../../view/internal/shared.js";
import { createGeneralStore } from "../../mocks/store/store.js";
import { createActivity, createDataHolder } from "../../utils/activity.js";
import { TestWrapper } from "../../utils/rtl/testWrapper.js";

// Spies rather than vi.mock: a hoisted module mock does not apply when another test file has
// already loaded the module into the shared registry (vitest runs with isolate: false).
const mockUiModel = {
	header: { id: "test-ui-model" },
	content: { component: { componentType: "DropDownSelection" } }
};

const mockModelElement = {
	id: "test-element-id",
	annotations: [{ name: "a12-relationship-ui-model-reference", value: "test-ui-model" }]
} as never;
const mockProps = {
	modelElement: mockModelElement as never,
	config: {
		renderOptions: { state: { ui: { readonly: false } } as never },
		parentPath: []
	} as never
};

describe("CustomScreenElement dropdown source doc ref resolution", () => {
	const activityId = "test-activity";
	const instanceId = serializeInstanceId("test-ui-model", "DropDownSelection");
	const DropDownStub = () => <div data-testid="dropdown-ng" />;
	const stubComponentMap = { ...DefaultComponentMap, DropDown: DropDownStub };

	beforeEach(() => {
		vi.spyOn(Enablements, "isHidden").mockReturnValue(false);
		vi.spyOn(shared, "useRelationshipUiModel").mockReturnValue(mockUiModel as never);
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	function renderInEngine(element: React.ReactNode, store: ReturnType<typeof createGeneralStore>) {
		return render(
			<TestWrapper store={store}>
				<ViewViews.ActivityContext.Provider value={{ activityId } as never}>
					<RelationshipEngineContextProvider componentMap={stubComponentMap} widgetMap={DefaultWidgetMap}>
						{element}
					</RelationshipEngineContextProvider>
				</ViewViews.ActivityContext.Provider>
			</TestWrapper>
		);
	}

	test("renders the dropdown when its data holder resolves a source", () => {
		const store = createGeneralStore({
			activities: [
				createActivity({
					id: activityId,
					descriptor: { model: "CRUD", instance: "root-doc" },
					dataHolders: [
						createDataHolder({
							descriptor: RelationshipEngineDataHolder.DropdownSelectionDataHolder.createDescriptor(instanceId),
							slices: {
								id: instanceId,
								uiConfiguration: mockUiModel.content.component,
								sourceEntity: { docRef: "doc-1", role: "target" }
							}
						})
					]
				})
			]
		});

		const { getByTestId } = renderInEngine(<CustomScreenElement {...mockProps} />, store);

		expect(getByTestId("dropdown-ng")).toBeDefined();
	});

	test("renders the real DropDownNG content once its source doc ref resolves", () => {
		const AutocompleteStub = ({ label }: { label: string }) => <div data-testid="autocomplete-stub">{label}</div>;
		const widgetMapWithAutocompleteStub = {
			...DefaultWidgetMap,
			Autocomplete: AutocompleteStub as unknown as typeof DefaultWidgetMap.Autocomplete
		};

		const store = createGeneralStore({
			activities: [
				createActivity({
					id: activityId,
					descriptor: { model: "CRUD", instance: "root-doc" },
					dataHolders: [
						createDataHolder({
							descriptor: RelationshipEngineDataHolder.DropdownSelectionDataHolder.createDescriptor(instanceId),
							data: {
								availableItems: [],
								availableItemsFullCount: 0,
								selectedItem: undefined,
								links: []
							} satisfies RelationshipEngineDataHolder.DropdownSelectionDataHolder.Data,
							slices: {
								id: instanceId,
								uiConfiguration: mockUiModel.content.component,
								sourceEntity: { docRef: "doc-1", role: "target" }
							}
						})
					]
				})
			]
		});

		const { getByTestId } = render(
			<TestWrapper store={store}>
				<ViewViews.ActivityContext.Provider value={{ activityId } as never}>
					<RelationshipEngineContextProvider
						componentMap={DefaultComponentMap}
						widgetMap={widgetMapWithAutocompleteStub}>
						<CustomScreenElement {...mockProps} />
					</RelationshipEngineContextProvider>
				</ViewViews.ActivityContext.Provider>
			</TestWrapper>
		);

		expect(getByTestId("autocomplete-stub")).toBeDefined();
	});

	test("renders null when no activity is resolved for the source doc ref", () => {
		// The fail-closed gate now lives inside DropDownNG itself (it resolves its own
		// sourceDocRef), not in CustomScreenElement/useRelationshipUiModelComponent — render
		// through the real DefaultComponentMap.DropDown, not the stub, to exercise it.
		const store = createGeneralStore();

		const { container } = render(
			<TestWrapper store={store}>
				<ViewViews.ActivityContext.Provider value={{ activityId } as never}>
					<RelationshipEngineContextProvider componentMap={DefaultComponentMap} widgetMap={DefaultWidgetMap}>
						<CustomScreenElement {...mockProps} />
					</RelationshipEngineContextProvider>
				</ViewViews.ActivityContext.Provider>
			</TestWrapper>
		);

		expect(container.firstChild).toBeNull();
	});
});
