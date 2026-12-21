// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/data-provider
 * @experimental
 */

import { type Activity, ActivitySelectors, type Selector } from "@com.mgmtp.a12.client/client-core";

import { isSetCddInActivity } from "../isCddActivity.js";

/** @internal */
export function isParentCdmActivity(activity: Activity | undefined): activity is Activity {
	return activity !== undefined && isSetCddInActivity(activity);
}

/** @internal */
export function linkedActivities(
	activityId: string
): Selector<{ initiatingActivity: Activity | undefined; activity: Activity | undefined }> {
	return (state) => {
		const activity = ActivitySelectors.activityById(activityId)(state);

		const initiatingActivity = ActivitySelectors.activityById(activity?.initiatingActivityId || "")(state);

		return { initiatingActivity, activity };
	};
}
