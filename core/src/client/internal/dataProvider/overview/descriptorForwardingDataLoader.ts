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
