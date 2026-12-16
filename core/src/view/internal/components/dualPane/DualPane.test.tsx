// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { Provider } from "react-redux";

import { render, screen } from "@testing-library/react";
import { legacy_configureStore as configureStore } from "redux-mock-store";
import { ThemeProvider } from "styled-components";
import { test, expect, describe } from "vitest";

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import { getBaseTheme } from "@com.mgmtp.a12.widgets/widgets-core";

import type { RelationshipUiModel } from "../../../../models/index.js";
import { RelationshipEngineEvents } from "../../../../models/index.js";
import { RelationshipEngineContextProvider } from "../../context/RelationshipEngineContext.js";
import { DefaultComponentMap, DefaultWidgetMap } from "../../default.js";

import { DualPaneNG } from "./DualPane.js";

const baseTheme = getBaseTheme();
const ACTIVITY_ID = "dual-pane-test-activity";
const CUSTOM_BUTTON_LABEL = "custom add button";

function buildUiModel(): RelationshipUiModel {
	const uiModel: DeepPartial<RelationshipUiModel> = {
		header: { id: "TeamComponents_RuM", modelType: "relationship-ui", modelVersion: "2.1.0" },
		content: {
			relationshipName: "ComponentTeam_Re",
			targetRole: "Component",
			component: {
				componentType: "DualPaneSelection",
				availableItemsOverviewModel: "Candidate_Ov",
				selectedItemsOverviewModel: "Selected_Ov",
				buttons: [{ event: RelationshipEngineEvents.ADD_DOCUMENT, label: [{ locale: "en", text: "Add" }] }]
			}
		}
	};

	return uiModel as RelationshipUiModel;
}

interface DualPaneStoreState {
	activities: Record<string, Activity>;
	models: {
		applicationModel: unknown;
		models: unknown;
		modelGraph: { documentModels: unknown[]; relationshipModels: unknown[]; composeDocumentModels: unknown[] };
	};
}

function buildStoreState(): DualPaneStoreState {
	const storeState: DeepPartial<DualPaneStoreState> = {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				descriptor: { model: "CRUD" },
				activationTimestamp: 0,
				dataHolders: [
					{
						descriptor: { model: "CRUD" },
						data: {},
						loadingState: "loaded",
						savingState: "not_saved",
						dirty: false,
						busy: false,
						slices: {}
					}
				]
			}
		},
		models: {
			applicationModel: {},
			models: {},
			modelGraph: { documentModels: [], relationshipModels: [], composeDocumentModels: [] }
		}
	};

	return storeState as DualPaneStoreState;
}

function renderDualPane() {
	const store = configureStore()(buildStoreState());
	const StubOverviewEngine = () => null;
	const CustomButton = () => <button type="button">{CUSTOM_BUTTON_LABEL}</button>;
	const componentMap = { ...DefaultComponentMap, Button: CustomButton, OverviewEngine: StubOverviewEngine };

	return render(
		<Provider store={store}>
			<ThemeProvider theme={baseTheme}>
				<RelationshipEngineContextProvider componentMap={componentMap} widgetMap={DefaultWidgetMap}>
					<DualPaneNG uiModel={buildUiModel()} activityId={ACTIVITY_ID} />
				</RelationshipEngineContextProvider>
			</ThemeProvider>
		</Provider>
	);
}

describe("DualPaneNG Button slot resolution", () => {
	test("renders the add button through ComponentMap.Button instead of the built-in ButtonNG", () => {
		renderDualPane();

		expect(screen.getByRole("button", { name: CUSTOM_BUTTON_LABEL })).toBeTruthy();
	});
});
