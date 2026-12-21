// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { useContext } from "react";
import { useSelector } from "react-redux";

import { Activity, ActivitySelectors, ViewViews } from "@com.mgmtp.a12.client/client-core";
import { THUMBNAIL_SLICE } from "@com.mgmtp.a12.client/client-core/lib/core/activity/a12-internal/thumbnails/slice.js";

export function useThumbnails(): Record<string, string> | undefined {
	const activityId = useContext(ViewViews.ActivityContext)?.activityId;
	return useSelector(
		ActivitySelectors.activityPropById(
			activityId ?? "",
			(a) => Activity.findDefaultDataHolder(a)?.slices[THUMBNAIL_SLICE]
		)
	);
}
