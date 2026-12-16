// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { Provider } from "react-redux";

import { render } from "@testing-library/react";
import { legacy_configureStore as configureStore } from "redux-mock-store";
import { vi, test, expect, describe, afterEach, beforeEach } from "vitest";

import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import {
	DefaultComponentMap,
	DefaultWidgetMap,
	OverviewEngineSelectors,
	type OverviewEngineFactories,
	type JSONDocument,
	type UiState
} from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import type { RelationshipUiModel } from "../../../../models/index.js";
import {
	ModelSelectors,
	ChangelogSelectors,
	DocumentGraphSelectors,
	UiStateSelectors
} from "../../../../store/index.js";
import { RelationshipEngineComponentContextProvider } from "../../context/ComponentContext.js";

import { OverviewEngineNG } from "./OverviewEngine.js";

const ACTIVITY_ID = "overview-engine-wrapper-test-activity";
const DATA_HOLDER_DESCRIPTOR = { type: "selected", feature: "relationship", instanceId: "instance-1" } as const;
const BASE_UI_STATE: UiState = { disabled: false };
const DATA_TABLE_ACTIVITY_ID = "overview-engine-data-table-activity";
const SAVED_ROWS: JSONDocument[] = [
	{ id: "doc-1", modelId: "Person" },
	{ id: "doc-2", modelId: "Person" }
];

type CapturedViewComponentProps = OverviewEngineFactories.ViewComponentProps & { readonly uiState?: UiState };

let capturedProps: CapturedViewComponentProps | undefined;

vi.mock("@com.mgmtp.a12.overviewengine/overviewengine-core", async (importOriginal) => {
	return {
		// eslint-disable-next-line @typescript-eslint/consistent-type-imports
		...(await importOriginal<typeof import("@com.mgmtp.a12.overviewengine/overviewengine-core")>()),
		OverviewEngineFactories: {
			ViewComponent: (props: CapturedViewComponentProps) => {
				capturedProps = props;

				return null;
			}
		}
	};
});

function buildUiModel(): RelationshipUiModel {
	return {
		content: { relationshipName: "SomeRelationship", targetRole: "target" }
	} as RelationshipUiModel;
}

function renderOverviewEngine() {
	const store = configureStore()({ activities: {} });

	return render(
		<Provider store={store}>
			<RelationshipEngineComponentContextProvider
				activityId={ACTIVITY_ID}
				uiModel={buildUiModel()}
				dataHolderDescriptor={DATA_HOLDER_DESCRIPTOR}
				instanceId="instance-1"
				sourceDocRef={undefined}>
				<OverviewEngineNG
					activityId={ACTIVITY_ID}
					paneType="tableList"
					uiModel={buildUiModel()}
					name="overview-engine-wrapper-test"
				/>
			</RelationshipEngineComponentContextProvider>
		</Provider>
	);
}

describe("com.mgmtp.a12.relationshipengine-core.view.internal.components.overviewEngine.OverviewEngine", () => {
	beforeEach(() => {
		capturedProps = undefined;
		vi.spyOn(ActivitySelectors, "activityPropById").mockReturnValue(() => undefined);
		vi.spyOn(ModelSelectors, "relationshipModel").mockReturnValue(() => undefined);
		const noAddedLinks: never[] = [];
		vi.spyOn(ChangelogSelectors, "addedLinks").mockReturnValue(() => noAddedLinks);
		vi.spyOn(ChangelogSelectors, "draftingDocs").mockReturnValue(() => noAddedLinks);
		vi.spyOn(ChangelogSelectors, "draftingLinks").mockReturnValue(() => noAddedLinks);
		vi.spyOn(ModelSelectors, "isExcludeMode").mockReturnValue(() => false);
		const noLifecycle = { added: [], removed: [], withdrawn: [] };
		vi.spyOn(ChangelogSelectors, "lifecycleStatesByDoc").mockReturnValue(
			() => noLifecycle as unknown as ReturnType<ReturnType<typeof ChangelogSelectors.lifecycleStatesByDoc>>
		);
		vi.spyOn(DocumentGraphSelectors, "documentGraph").mockReturnValue(() => undefined);
		vi.spyOn(OverviewEngineSelectors, "uiState").mockReturnValue(() => BASE_UI_STATE);
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	test("with a child Activity active, uiState.disabled === true arrives at ViewComponent", () => {
		vi.spyOn(UiStateSelectors, "hasActiveChildActivity").mockReturnValue(() => true);

		renderOverviewEngine();

		expect(capturedProps?.uiState?.disabled).toBe(true);
	});

	test("with no child Activity active, no uiState key is present in the received props", () => {
		vi.spyOn(UiStateSelectors, "hasActiveChildActivity").mockReturnValue(() => false);

		renderOverviewEngine();

		expect(capturedProps).not.toHaveProperty("uiState");
	});

	test("paneType and uiModel are stripped and never reach ViewComponent", () => {
		vi.spyOn(UiStateSelectors, "hasActiveChildActivity").mockReturnValue(() => false);

		renderOverviewEngine();

		expect(capturedProps).not.toHaveProperty("paneType");
		expect(capturedProps).not.toHaveProperty("uiModel");
	});

	test("data-graph patching still passes through when unlocked", () => {
		vi.spyOn(UiStateSelectors, "hasActiveChildActivity").mockReturnValue(() => false);

		const store = configureStore()({ activities: {} });
		const documents: JSONDocument[] = [{ id: "doc-1", modelId: "SomeModel" }];

		render(
			<Provider store={store}>
				<RelationshipEngineComponentContextProvider
					activityId={ACTIVITY_ID}
					uiModel={buildUiModel()}
					dataHolderDescriptor={DATA_HOLDER_DESCRIPTOR}
					instanceId="instance-1"
					sourceDocRef={undefined}>
					<OverviewEngineNG
						activityId={ACTIVITY_ID}
						paneType="tableList"
						uiModel={buildUiModel()}
						name="overview-engine-wrapper-test"
						data={documents}
					/>
				</RelationshipEngineComponentContextProvider>
			</Provider>
		);

		expect(capturedProps?.data).toStrictEqual(documents);
	});
});

function renderPane(options: {
	readonly paneType: "candidate" | "link" | "tableList";
	readonly props?: Partial<OverviewEngineFactories.ViewComponentProps>;
}) {
	render(
		<Provider store={configureStore()({ activities: {} })}>
			<RelationshipEngineComponentContextProvider
				activityId={DATA_TABLE_ACTIVITY_ID}
				uiModel={{ content: { relationshipName: "Rel", targetRole: "target" } } as RelationshipUiModel}
				dataHolderDescriptor={DATA_HOLDER_DESCRIPTOR}
				instanceId="instance-1"
				sourceDocRef="source-doc">
				<OverviewEngineNG
					activityId={DATA_TABLE_ACTIVITY_ID}
					paneType={options.paneType}
					uiModel={{ content: { relationshipName: "Rel", targetRole: "target" } } as RelationshipUiModel}
					name="data-table-test"
					data={SAVED_ROWS}
					{...options.props}
				/>
			</RelationshipEngineComponentContextProvider>
		</Provider>
	);
}

describe("com.mgmtp.a12.relationshipengine-core.view.internal.components.overviewEngine.OverviewEngine DataTable", () => {
	beforeEach(() => {
		capturedProps = undefined;
		vi.spyOn(ActivitySelectors, "activityPropById").mockReturnValue(() => undefined);
		vi.spyOn(UiStateSelectors, "hasActiveChildActivity").mockReturnValue(() => false);
		vi.spyOn(ModelSelectors, "relationshipModel").mockReturnValue(() => undefined);
		vi.spyOn(ModelSelectors, "isExcludeMode").mockReturnValue(() => false);
		vi.spyOn(DocumentGraphSelectors, "documentGraph").mockReturnValue(() => undefined);
		vi.spyOn(ChangelogSelectors, "addedLinks").mockReturnValue(() => []);
		vi.spyOn(ChangelogSelectors, "draftingDocs").mockReturnValue(() => [
			{ docRef: "draft-doc", document: {}, documentModelName: "Person" }
		]);
		vi.spyOn(ChangelogSelectors, "draftingLinks").mockReturnValue(() => []);
		const lifecycle = { added: [], removed: ["doc-1"], withdrawn: [] };
		vi.spyOn(ChangelogSelectors, "lifecycleStatesByDoc").mockReturnValue(() => lifecycle as never);
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	test.each(["candidate", "link", "tableList"] as const)("the %s pane renders with the DataTable", (paneType) => {
		renderPane({ paneType });

		expect(capturedProps?.enableDataTable).toBe(true);
	});

	test("a pane cannot switch back to the legacy Table", () => {
		renderPane({ paneType: "link", props: { enableDataTable: false } });

		expect(capturedProps?.enableDataTable).toBe(true);
	});

	test("the DataTable widget of the widget map is wrapped, the Table widget is left alone", () => {
		renderPane({ paneType: "link", props: { widgetMap: DefaultWidgetMap } });

		expect(capturedProps?.widgetMap?.Table).toBe(DefaultWidgetMap.Table);
		expect(capturedProps?.widgetMap?.DataTable).toBeDefined();
		expect(capturedProps?.widgetMap?.DataTable).not.toBe(DefaultWidgetMap.DataTable);
	});

	test("a componentMap prop reaches ViewComponent unchanged", () => {
		renderPane({ paneType: "link", props: { componentMap: DefaultComponentMap } });

		expect(capturedProps?.componentMap).toBe(DefaultComponentMap);
	});

	// Overview Engine falls back to its default DataTable there, which must be wrapped as well.
	test.each([
		["without a widget map", undefined],
		["with a widget map lacking a DataTable", { ...DefaultWidgetMap, DataTable: undefined }]
	])("the DataTable is wrapped %s", (_case, widgetMap) => {
		renderPane({ paneType: "link", props: { widgetMap } });

		expect(capturedProps?.widgetMap?.DataTable).toBeDefined();
		expect(capturedProps?.widgetMap?.DataTable).not.toBe(DefaultWidgetMap.DataTable);
	});

	test("the link pane lists drafting rows first and keeps removed rows", () => {
		renderPane({ paneType: "link" });

		expect(capturedProps?.data?.map((row) => row?.id)).toStrictEqual(["draft-doc", "doc-1", "doc-2"]);
	});

	test("the Table List pane drops removed rows", () => {
		renderPane({ paneType: "tableList" });

		expect(capturedProps?.data?.map((row) => row?.id)).toStrictEqual(["draft-doc", "doc-2"]);
	});

	test("the candidate pane gets no drafting rows", () => {
		renderPane({ paneType: "candidate" });

		expect(capturedProps?.data).toStrictEqual(SAVED_ROWS);
	});
});
