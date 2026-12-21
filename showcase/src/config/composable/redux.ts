// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { compose, type Dispatch } from "redux";

import { ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";
import {
	ModelActions,
	NotificationActions,
	ApplicationActions,
	type ComposeEnhancer,
	type A12ApplicationConfig
} from "@com.mgmtp.a12.client/client-core";
import { ConnectorLocator, type RestServerConnector } from "@com.mgmtp.a12.utils/utils-connector/lib/main/index.js";

export async function fetchModelGraph(dispatch: Dispatch): Promise<void> {
	try {
		const serverConnector = ConnectorLocator.getInstance().getServerConnector() as RestServerConnector;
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

export function createComposeEnhancer(): ComposeEnhancer | undefined {
	return (...enhancers) => (enableReduxDevTools() ?? compose)(...enhancers);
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

export const withReduxDevtool = <T extends A12ApplicationConfig>(cfg: T): T => ({
	...cfg,
	config: { ...cfg.config, composeEnhancer: createComposeEnhancer() }
});
