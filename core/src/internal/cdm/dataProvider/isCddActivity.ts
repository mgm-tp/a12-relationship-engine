// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/data-provider
 * @experimental
 */
import { Activity } from "@com.mgmtp.a12.client/client-core";

import { isSetCdd } from "../cdd/redux/dhReducersImpl.js";

/** @internal */
export function isSetCddInActivity(activity: Activity): boolean {
	return isSetCdd(Activity.findDefaultDataHolder(activity)?.data);
}
