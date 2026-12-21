// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module server-connectors
 */

import { type JsonRpc2Response } from "@com.mgmtp.a12.dataservices/dataservices-access";
import {
	ConnectorLocator,
	type RestRequestPayload,
	type RestServerConnector
} from "@com.mgmtp.a12.utils/utils-connector/lib/main/index.js";
import { LoggerFactory } from "@com.mgmtp.a12.utils/utils-logging";

const logger = LoggerFactory.getLogger("extensions/platform-server-connectors");

type TypeGuard<T, U extends T> = (obj: T) => obj is U;

/** @internal */
async function fetchServerRequest(request: RestRequestPayload): Promise<Response> {
	logger.log("Request", request);
	const response = await (ConnectorLocator.getInstance().getServerConnector() as RestServerConnector).fetchData(
		request
	);
	logger.log("Response", response);

	/**
	 * NOTE: The RestServerConnecter uses an error filter that will always reject
	 * if the fetch `response.ok` is `false`. Therefore, the following code will
	 * not be reached.
	 *
	 * However, we cannot guarantee this for the future therefore we will keep it.
	 */
	if (!response.ok) {
		throw new Error(response.statusText);
	}

	return response;
}

/** @internal */
export const RestRequestDispatcher = {
	async raw(request: RestRequestPayload): Promise<Response> {
		return await fetchServerRequest(request);
	},
	async text(request: RestRequestPayload): Promise<string> {
		return (await fetchServerRequest(request)).text();
	},
	async blob(request: RestRequestPayload): Promise<Blob> {
		return (await fetchServerRequest(request)).blob();
	},
	async json<T>(
		request: RestRequestPayload,
		responseChecker: TypeGuard<T | JsonRpc2Response.JsonRpc2Error, T>
	): Promise<T> {
		const response = await fetchServerRequest(request);
		const data = await response.json();

		if (!responseChecker(data)) {
			throw new Error("The server response cannot be interpreted!");
		}

		return data;
	}
};
