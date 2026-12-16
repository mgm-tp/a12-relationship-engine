// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { call } from "typed-redux-saga";

import {
	maybeAsyncFnWrapper,
	type BuildRequestsParams,
	type OverviewEngineDataLoader,
	type RequestSelectorMap as OERequestSelectorMap
} from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import type { LoadListDocumentsConfigWithDescriptor } from "./types.js";

/**
 * Wraps an OE data loader so the `dataHolderDescriptor` OE already passes into `buildRequests`
 * (`OverviewEngineDataProvider.createExecutionPlan`) reaches `requestSelectorMap.loadListDocuments`,
 * which OE's default loader drops when assembling its own `LoadListDocumentsConfig` payload.
 * Delegates everything else to `inner` unchanged.
 * @internal
 */
export function createDescriptorForwardingDataLoader(inner: OverviewEngineDataLoader): OverviewEngineDataLoader {
	return {
		*buildRequests(params) {
			const { requestSelectorMap, dataHolderDescriptor } = params;
			// loadListDocuments delegates to the ORIGINAL map, not the patched copy
			const patchedSelectorMap: OERequestSelectorMap = {
				...requestSelectorMap,
				loadListDocuments: (config) => {
					const configWithDescriptor: LoadListDocumentsConfigWithDescriptor = { ...config, dataHolderDescriptor };

					return requestSelectorMap.loadListDocuments(configWithDescriptor);
				}
			};
			const patchedParams: BuildRequestsParams = { ...params, requestSelectorMap: patchedSelectorMap };

			return yield* call(maybeAsyncFnWrapper(inner.buildRequests.bind(inner)), patchedParams);
		},
		*handleResponses(params) {
			return yield* call(maybeAsyncFnWrapper(inner.handleResponses.bind(inner)), params);
		}
	};
}
