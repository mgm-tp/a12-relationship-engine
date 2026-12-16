// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type React from "react";
import { Provider } from "react-redux";

import { render } from "@testing-library/react";
import { legacy_configureStore as configureStore } from "redux-mock-store";
import { vi, test, expect, describe, afterEach } from "vitest";

import { ViewViews } from "@com.mgmtp.a12.client/client-core";
import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import { type FormModelMap, DefaultFormModelMap } from "@com.mgmtp.a12.formengine/formengine-core";

import {
	useRelationshipEngineContext,
	type RelationshipEngineContextType
} from "./context/RelationshipEngineContext.js";
import { DefaultComponentMap, DefaultWidgetMap } from "./default.js";
import { createRelationshipEngineFormModelMap } from "./FormModelMap.js";

type ScreenProps = FormModelMap.FormModelComponentProps<FormModel.Screen>;

const ACTIVITY_ID = "form-model-map-test-activity";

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

function ContextCapture(props: {
	readonly onContext: (context: RelationshipEngineContextType) => void;
}): React.ReactNode {
	const context = useRelationshipEngineContext((ctx) => ctx);
	props.onContext(context);

	return null;
}

function renderFactoryScreen(
	onContext: (context: RelationshipEngineContextType) => void,
	options?: Parameters<typeof createRelationshipEngineFormModelMap>[0]
) {
	const store = configureStore()({ activities: {} });
	// vi.spyOn needs a mutable property type to type-check.
	const screenEntry = DefaultFormModelMap.Screen as unknown as { component: (props: ScreenProps) => React.ReactNode };
	vi.spyOn(screenEntry, "component").mockImplementation(() => <ContextCapture onContext={onContext} />);

	const formModelMap = createRelationshipEngineFormModelMap(options);
	const ScreenComponent = formModelMap.Screen.component;

	return render(
		<Provider store={store}>
			<ViewViews.ActivityContext.Provider value={{ activityId: ACTIVITY_ID } as never}>
				<ScreenComponent {...screenProps()} />
			</ViewViews.ActivityContext.Provider>
		</Provider>
	);
}

describe("createRelationshipEngineFormModelMap context threading", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	test("uses the caller's complete componentMap and widgetMap instead of the defaults", () => {
		const CustomButton = () => null;
		const CustomAutocomplete = () => null;
		const callerComponentMap = { ...DefaultComponentMap, Button: CustomButton };
		const callerWidgetMap = { ...DefaultWidgetMap, Autocomplete: CustomAutocomplete };
		let captured: RelationshipEngineContextType | undefined;

		renderFactoryScreen(
			(ctx) => {
				captured = ctx;
			},
			{
				componentMap: callerComponentMap,
				widgetMap: callerWidgetMap
			}
		);

		expect(captured?.componentMap).toBe(callerComponentMap);
		expect(captured?.widgetMap).toBe(callerWidgetMap);
	});

	test("omitting componentMap/widgetMap keeps the defaults by reference, not an internal merge", () => {
		let captured: RelationshipEngineContextType | undefined;

		renderFactoryScreen((ctx) => {
			captured = ctx;
		});

		expect(captured?.componentMap).toBe(DefaultComponentMap);
		expect(captured?.widgetMap).toBe(DefaultWidgetMap);
	});
});
