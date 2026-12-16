// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import type { RequestSelectorMap as OERequestSelectorMap } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

/**
 * OE's `LoadListDocumentsConfig` extended with the data-holder descriptor. OE's
 * `createExecutionPlan` already passes `dataHolderDescriptor` into `buildRequests`, but its default
 * loader drops it before calling `requestSelectorMap.loadListDocuments` — `descriptorForwardingDataLoader`
 * re-forwards it as this extended config so `findMatchingDataHolder` can resolve the exact sibling
 * holder instead of colliding on overview-model id alone.
 * @internal
 */
export type LoadListDocumentsConfigWithDescriptor = OERequestSelectorMap.LoadListDocumentsConfig & {
	readonly dataHolderDescriptor?: Activity.DataHolderDescriptor;
};
