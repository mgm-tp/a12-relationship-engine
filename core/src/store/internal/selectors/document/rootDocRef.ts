// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Selector } from "@com.mgmtp.a12.client/client-core";
import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";

/** Selects the root document reference of the given activity's current document and link state. @experimental */
export function rootDocRef(activityId: string): Selector<string | undefined> {
	return (state) => rootDocRefReselect(state, activityId);
}

const rootDocRefReselect = (state: object, activityId: string) =>
	ActivitySelectors.activityPropById(activityId, (a) => a?.descriptor.instance)(state);
