// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import "./config/dev.config.js";
import "./config/server-connector.js";
import "@com.mgmtp.a12.widgets/widgets-core/styles/basic.css";

import React from "react";
import { Provider } from "react-redux";

import { pipe } from "fp-ts/lib/function.js";
import * as ReactDOM from "react-dom/client";
import type { Store } from "redux";

import {
	withModel,
	addWrapper,
	ModelActions,
	addCustomSagas,
	withDynamicConfig,
	ModuleRegistryProvider,
	type A12ApplicationConfig,
	createA12ApplicationSetup,
	APPLICATION_MODEL_PLACEHOLDER
} from "@com.mgmtp.a12.client/client-core";
import { withDataServicesConfiguration } from "@com.mgmtp.a12.client/client-core/dataServicesAdapter";
import { addDeepLinkingSagas } from "@com.mgmtp.a12.client/client-core/deepLinking";
import { withDirtyHandling } from "@com.mgmtp.a12.client/client-core/dirtyHandling";
import { withPlatformModelLoader } from "@com.mgmtp.a12.client/client-core/modelLoader";
import { withCRUD } from "@com.mgmtp.a12.crud/crud-core";
import { withFormEngine } from "@com.mgmtp.a12.formengine/formengine-core";
import { platformAttachmentLoader } from "@com.mgmtp.a12.formengine/formengine-core";
import { withOverviewEngine } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import {
	withRelationshipEngine,
	RelationshipEngineFactories
} from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";

import {
	withTheme,
	fetchModelGraph,
	withSizeDetector,
	withNotification,
	withReduxDevtool
} from "./config/composable/index.js";
import { ShowcaseContextProvider } from "./context.js";
import { createModules } from "./modules/index.js";
import { addChildCategorySaga } from "./saga/add-child-category.js";
import { reloadOnProductTypeChangeSaga } from "./saga/reload-on-product-type-change.js";
import { createViewNGComponents } from "./viewNGComponents.js";
import { handleErrorSaga } from "./views/showcaseOverview/handleErrorSaga.js";
import { selectRowReadonlySaga } from "./views/showcaseOverview/showcaseOverviewSagas.js";

createModules(createViewNGComponents("new"), "new").forEach((module) =>
	ModuleRegistryProvider.getInstance().addModule(module)
);

const withShowcaseContext = <T extends A12ApplicationConfig>(cfg: T) =>
	addWrapper(ShowcaseContextProvider, "outer")(cfg);

const initialConfig: A12ApplicationConfig = {
	config: { overridePlatformSagas: [], dataHandlers: [] },
	initialActions: ({ dispatch }: Store) => fetchModelGraph(dispatch),
	deepLinking: { config: { applyTriggers: [ModelActions.setModelGraph] } },
	// Every table of the composable showcase renders with the DataTable, as the Relationship Engine panes always do.
	// Views the modules mount directly bypass these view configs and set the flag themselves (viewNGComponents.tsx,
	// the customization examples).
	formEngine: {
		sagas: RelationshipEngineFactories.createFormEngineSagaOptions({ attachmentLoader: platformAttachmentLoader }),
		viewConfig: { enableDataTable: true }
	},
	overviewEngine: { viewConfig: { enableDataTable: true } },
	crud: { viewConfig: { overviewCRUD: { enableDataTable: true }, formCRUD: { enableDataTable: true } } }
};

const { store, initialActions, Component } = createA12ApplicationSetup(
	pipe(
		initialConfig,
		addCustomSagas(selectRowReadonlySaga, handleErrorSaga),

		withModel(APPLICATION_MODEL_PLACEHOLDER), // not used, DynamicConfiguration provides the model
		withDynamicConfig,
		withDataServicesConfiguration,
		withFormEngine,
		withOverviewEngine,
		withRelationshipEngine,
		withCRUD,
		withPlatformModelLoader,

		withShowcaseContext,
		withTheme,
		withSizeDetector,
		withNotification,
		withReduxDevtool,
		withDirtyHandling,
		addDeepLinkingSagas,

		addCustomSagas(addChildCategorySaga, reloadOnProductTypeChangeSaga)
	)
);

// ----- Mount Application -----
const mountPoint = document.createElement("div");
mountPoint.classList.add("base");
document.body.appendChild(mountPoint);

initialActions().then(() => {
	ReactDOM.createRoot(mountPoint).render(
		<React.StrictMode>
			<Provider store={store}>{Component}</Provider>
		</React.StrictMode>
	);
});
