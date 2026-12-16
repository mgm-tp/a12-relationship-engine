// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React from "react";
import { useSelector } from "react-redux";

import type { Activity, Selector } from "@com.mgmtp.a12.client/client-core";

import { DataHolderSelectors } from "../../../../store/index.js";

import { sourceDocRefFromDataHolder } from "./sourceDocRefFromDataHolder.js";

/**
 * Resolves the source document reference of the data holder matching `descriptor` within
 * `activityId`. Returns `undefined` while the data holder or its source is unresolved — callers
 * decide how to handle that themselves.
 * @internal
 */
export function useSourceDocRefForDescriptor(
	activityId: string,
	descriptor: Activity.DataHolderDescriptor
): string | undefined {
	const selector: Selector<string | undefined> = React.useCallback(
		(state) => {
			const dataHolder = DataHolderSelectors.byDescriptor(activityId, descriptor)(state);

			return sourceDocRefFromDataHolder(dataHolder);
		},
		[activityId, descriptor]
	);

	return useSelector(selector);
}
