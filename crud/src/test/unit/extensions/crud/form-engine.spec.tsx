// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { Provider } from "react-redux";

import { render, screen } from "@testing-library/react";
import { vi, test, expect, describe, beforeEach } from "vitest";

import { ViewViews } from "@com.mgmtp.a12.client/client-core";
import type * as FormEngineCore from "@com.mgmtp.a12.formengine/formengine-core";
import { DefaultFormModelMap } from "@com.mgmtp.a12.formengine/formengine-core";
import type { FormModel, FormModelMap } from "@com.mgmtp.a12.formengine/formengine-core";
import { RelationshipEngineFactories } from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";
import type * as RelationshipEngineCore from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";

import { CRUDFormEngineView } from "../../../../internal/components/form-engine.js";
import { createInternalClientError } from "../../../mocks/errors/activity-error.js";
import { createGeneralStore } from "../../../mocks/store/store.js";
import { createActivity } from "../../../utils/activity.js";
import { TestWrapper } from "../../../utils/testWrapper.js";

const formEngineSpy = vi.fn();

vi.mock("@com.mgmtp.a12.formengine/formengine-core", async (importOriginal) => {
	const actual = await importOriginal<typeof FormEngineCore>();

	return {
		...actual,
		FormEngineViews: {
			...actual.FormEngineViews,
			FormEngine: (props: unknown) => {
				formEngineSpy(props);

				return null;
			}
		}
	};
});

vi.mock("@com.mgmtp.a12.relationshipengine/relationshipengine-core", async (importOriginal) => {
	const actual = await importOriginal<typeof RelationshipEngineCore>();
	const RelationshipScreenContent = () => <div>relationship engine screen</div>;

	return {
		...actual,
		RelationshipEngineFactories: {
			...actual.RelationshipEngineFactories,
			useFormEngineEnablements: (_activityId: string, base: unknown) => base,
			createFormModelMap: (...args: Parameters<typeof actual.RelationshipEngineFactories.createFormModelMap>) => ({
				...actual.RelationshipEngineFactories.createFormModelMap(...args),
				Screen: { component: RelationshipScreenContent }
			})
		}
	};
});

const ACTIVITY_ID = "crud-form-engine-activity";

type ScreenProps = FormModelMap.FormModelComponentProps<FormModel.Screen>;

function buildFormModelMap(partial: Partial<FormModelMap>): FormModelMap {
	return { ...DefaultFormModelMap, ...partial };
}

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

function renderCRUDFormEngineView(formModelMap?: FormModelMap) {
	const activity = createActivity({ id: ACTIVITY_ID });
	const store = createGeneralStore({ activities: [activity] });

	return render(
		<Provider store={store}>
			<CRUDFormEngineView activityId={ACTIVITY_ID} name="View" modelDescriptors={[]} formModelMap={formModelMap} />
		</Provider>
	);
}

function lastFormModelMap(): FormModelMap {
	const [props] = formEngineSpy.mock.calls.at(-1) as [{ formModelMap: FormModelMap }];

	return props.formModelMap;
}

function renderScreen(ScreenComponent: FormModelMap.FormModelMapEntry<FormModel.Screen>["component"], error: unknown) {
	const activity = createActivity({ id: ACTIVITY_ID, activityDataHolder: { error: error as never } });
	const store = createGeneralStore({ activities: [activity] });

	return render(
		<Provider store={store}>
			<TestWrapper>
				<ViewViews.ActivityContext.Provider value={{ activityId: ACTIVITY_ID } as never}>
					<ScreenComponent {...screenProps()} />
				</ViewViews.ActivityContext.Provider>
			</TestWrapper>
		</Provider>
	);
}

describe("CRUDFormEngineView formModelMap honoring", () => {
	beforeEach(() => {
		formEngineSpy.mockClear();
	});

	test("a caller-supplied entry reaches the rendered FormEngineViews.FormEngine", () => {
		const CustomControl = () => null;

		renderCRUDFormEngineView(buildFormModelMap({ Control: { component: CustomControl } }));

		expect(lastFormModelMap().Control.component).toBe(CustomControl);
	});

	test("a formModelMap built without createFormModelMap's output loses Relationship Engine's CustomScreenElement/DetachedRepeat wiring", () => {
		const CustomControl = () => null;
		const relationshipFormModelMap = RelationshipEngineFactories.createFormModelMap();

		renderCRUDFormEngineView(buildFormModelMap({ Control: { component: CustomControl } }));

		const formModelMap = lastFormModelMap();
		expect(formModelMap.CustomScreenElement.component).toBe(DefaultFormModelMap.CustomScreenElement.component);
		expect(formModelMap.CustomScreenElement.component).not.toBe(relationshipFormModelMap.CustomScreenElement.component);
		expect(formModelMap.DetachedRepeat.component).toBe(DefaultFormModelMap.DetachedRepeat.component);
		expect(formModelMap.DetachedRepeat.component).not.toBe(relationshipFormModelMap.DetachedRepeat.component);
	});

	test("a caller map seeded from createFormModelMap's output preserves Relationship Engine's CustomScreenElement/DetachedRepeat wiring", () => {
		const CustomControl = () => null;
		const relationshipFormModelMap = RelationshipEngineFactories.createFormModelMap();

		renderCRUDFormEngineView(buildFormModelMap({ ...relationshipFormModelMap, Control: { component: CustomControl } }));

		const formModelMap = lastFormModelMap();
		expect(formModelMap.CustomScreenElement.component).toBe(relationshipFormModelMap.CustomScreenElement.component);
		expect(formModelMap.DetachedRepeat.component).toBe(relationshipFormModelMap.DetachedRepeat.component);
	});

	test("a caller-supplied Screen is used and the CRUD ErrorPanel still renders", () => {
		const CallerScreenContent = () => <div>caller screen</div>;

		renderCRUDFormEngineView(buildFormModelMap({ Screen: { component: CallerScreenContent } }));

		const ScreenComponent = lastFormModelMap().Screen.component;

		renderScreen(ScreenComponent, createInternalClientError("boom"));

		expect(screen.getByText("caller screen")).toBeInTheDocument();
		expect(screen.getByText("boom")).toBeInTheDocument();
	});

	test("a new inline formModelMap object literal per render keeps the wrapped Screen identity stable", () => {
		const CallerScreenContent = () => <div>caller screen</div>;

		const activity = createActivity({ id: ACTIVITY_ID });
		const store = createGeneralStore({ activities: [activity] });

		const { rerender } = render(
			<Provider store={store}>
				<CRUDFormEngineView
					activityId={ACTIVITY_ID}
					name="View"
					modelDescriptors={[]}
					formModelMap={buildFormModelMap({ Screen: { component: CallerScreenContent } })}
				/>
			</Provider>
		);
		const firstScreen = lastFormModelMap().Screen.component;

		rerender(
			<Provider store={store}>
				<CRUDFormEngineView
					activityId={ACTIVITY_ID}
					name="View"
					modelDescriptors={[]}
					formModelMap={buildFormModelMap({ Screen: { component: CallerScreenContent } })}
				/>
			</Provider>
		);
		const secondScreen = lastFormModelMap().Screen.component;

		expect(secondScreen).toBe(firstScreen);
	});

	test("with no formModelMap prop, behavior is identical to today (ErrorPanel + RE Screen)", () => {
		renderCRUDFormEngineView();

		const ScreenComponent = lastFormModelMap().Screen.component;

		renderScreen(ScreenComponent, createInternalClientError("today's default"));

		expect(screen.getByText("today's default")).toBeInTheDocument();
		expect(screen.getByText("relationship engine screen")).toBeInTheDocument();
	});
});
