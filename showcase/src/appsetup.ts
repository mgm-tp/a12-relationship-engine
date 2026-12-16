// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { compose, type Store, type Dispatch } from "redux";

import {
	ModelActions,
	type DataHandler,
	ActivitySelectors,
	ApplicationActions,
	NotificationActions,
	ApplicationFactories,
	type ComposeEnhancer,
	type ApplicationSetup,
	ModuleRegistryProvider,
	APPLICATION_MODEL_PLACEHOLDER
} from "@com.mgmtp.a12.client/client-core";
import { DeepLinkingFactories } from "@com.mgmtp.a12.client/client-core/deepLinking";
import { DirtyHandlingFactories } from "@com.mgmtp.a12.client/client-core/dirtyHandling";
import { createPlatformServerModelLoader } from "@com.mgmtp.a12.client/client-core/modelLoader";
import { CRUDFactories } from "@com.mgmtp.a12.crud/crud-core";
import { ModelGraph, DataServicesReducerMap } from "@com.mgmtp.a12.dataservices/dataservices-access";
import {
	FormModelProcessor,
	formEngineDataReducers,
	platformAttachmentLoader,
	createEmptyDocumentDataProvider,
	platformSingleDocumentDataProvider
} from "@com.mgmtp.a12.formengine/formengine-core";
import { OverviewEngineFactories } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import {
	cdmSagas,
	cddReducers,
	dgReducerFactory,
	createCdmMiddlewares,
	RelationshipReducers,
	createCddDataProvider,
	RelationshipFactories,
	type RequestSelectorMap,
	DefaultRequestSelectorMap,
	cddDataHolderReducerExtension
} from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";
import { ConnectorLocator, RestServerConnector } from "@com.mgmtp.a12.utils/utils-connector";

import { CustomFormEngineSelectors } from "./modules/examples/dynamic-models/selector.js";
import { createModules } from "./modules/index.js";
import { createViewNGComponents } from "./viewNGComponents.js";
import { handleErrorSaga } from "./views/showcaseOverview/handleErrorSaga.js";
import { selectRowReadonlySaga } from "./views/showcaseOverview/showcaseOverviewSagas.js";

function getServerURL(): string {
	return window.location.pathname.replace(/\/$/, "") + "/api";
}

const serverConnector = new RestServerConnector(getServerURL());
ConnectorLocator.createInstance(serverConnector);

let config: ApplicationSetup | undefined;

export function setup(): {
	store: Store;
	initialStoreActions(dispatch: Dispatch): Promise<void>;
} {
	createModules(createViewNGComponents("legacy"), "legacy").forEach((module) =>
		ModuleRegistryProvider.getInstance().addModule(module)
	);

	const reRequestSelectorMap: RequestSelectorMap = {
		...DefaultRequestSelectorMap,
		loadCandidates: (config) => (state) => {
			const request = DefaultRequestSelectorMap.loadCandidates(config)(state);

			return request;
		}
	};
	const dataHandlers: DataHandler[] = [
		createCddDataProvider({ requestSelectorMap: reRequestSelectorMap }),
		createEmptyDocumentDataProvider(),
		RelationshipFactories.createRelationshipDataProvider({ requestSelectorMap: reRequestSelectorMap }),
		platformSingleDocumentDataProvider,
		...OverviewEngineFactories.createDataProviders()
	];

	const dgReducers = dgReducerFactory(cddDataHolderReducerExtension);
	config = ApplicationFactories.createApplicationSetup({
		model: APPLICATION_MODEL_PLACEHOLDER, // not used, DynamicConfiguration provides the model
		modelLoader: createPlatformServerModelLoader({ modelProcessors: [FormModelProcessor] }),
		dataHandlers: dataHandlers,
		overridePlatformSagas: [
			...OverviewEngineFactories.createApplicationSagas(),
			...DirtyHandlingFactories.createSagas()
		],
		additionalMiddlewares: [
			CRUDFactories.createCRUDMiddleware(),
			...OverviewEngineFactories.createMiddlewares(),
			...createCdmMiddlewares({ engineStateSelector: CustomFormEngineSelectors.engineState })
		],
		customSagas: [
			...CRUDFactories.createSagas(),
			...RelationshipFactories.createSagas({ dataHandlers }),
			...DeepLinkingFactories.createSagas({
				applyTriggers: [ModelActions.setModelGraph]
			}),
			...cdmSagas({ attachmentLoader: platformAttachmentLoader }),
			selectRowReadonlySaga,
			handleErrorSaga
		],
		composeEnhancer: createComposeEnhancer(),
		dataReducers: [
			...RelationshipReducers.dataReducers,
			...OverviewEngineFactories.createDataReducers(),
			...formEngineDataReducers,
			...dgReducers,
			...cddReducers
		],
		reducerMap: { ...DataServicesReducerMap }
	});

	return { store: config.store, initialStoreActions };
}

function createComposeEnhancer(): ComposeEnhancer | undefined {
	return (...enhancers) => (enableReduxDevTools() ?? compose)(...enhancers);
}

async function initialStoreActions(dispatch: Dispatch): Promise<void> {
	try {
		const modelGraph = await serverConnector.fetchData(ModelGraph.build(true)).then((r) => r.json());
		dispatch(ModelActions.setModelGraph(modelGraph));
		dispatch(ApplicationActions.setBusy(false));
	} catch (e) {
		const error = e as Response;
		dispatch(
			NotificationActions.add({
				severity: "error",
				title: { key: "server.connection.failed" },
				message: { key: "any", defaults: { en: JSON.stringify(error.statusText, undefined, 2) } }
			})
		);
		throw error;
	}
}

declare let window: Window & {
	__REDUX_DEVTOOLS_EXTENSION_COMPOSE__?: ComposeEnhancer;
};

/**
 * Trick to enable Redux DevTools with TS: see https://www.npmjs.com/package/redux-ts
 */
function enableReduxDevTools(): ComposeEnhancer | undefined {
	return typeof window !== "undefined" && window.__REDUX_DEVTOOLS_EXTENSION_COMPOSE__ !== undefined
		? window.__REDUX_DEVTOOLS_EXTENSION_COMPOSE__
		: undefined;
}

/*
 * Listen to the window.onbeforeunload event to trigger a dialog
 * if there are dirty or locked activities when the application gets closed.
 */
window.onbeforeunload = () => {
	if (!config) {
		throw new Error("Application is not setup yet.");
	}

	const dirtyActivities = ActivitySelectors.allDirtyOrLockedActivities()(config.store.getState());

	if (dirtyActivities.length > 0) {
		return "There are unsaved or locked activities.";
	}

	return undefined;
};
