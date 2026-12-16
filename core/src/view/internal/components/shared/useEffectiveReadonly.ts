// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { useSelector } from "react-redux";

import { UiStateSelectors } from "../../../../store/index.js";

/**
 * Read-only when the caller says so, or while `activityId` has a live child Activity.
 * @internal
 */
export function useEffectiveReadonly(activityId: string, readonly: boolean | undefined): boolean {
	const hasActiveChildActivity = useSelector(UiStateSelectors.hasActiveChildActivity(activityId));

	return readonly === true || hasActiveChildActivity;
}
