// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { OverviewEngineApi } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

type RowActionStyling = OverviewEngineApi.RowActionStyling;

/**
 * Merges internal and consumer row action stylings. Internal's `hidden: true` wins
 * (inherited rows must never expose visible actions); consumer supplements otherwise.
 * @internal
 */
export function mergeRowActionStylings(
	internal: RowActionStyling,
	consumer: RowActionStyling | undefined
): RowActionStyling {
	if (consumer === undefined) {
		return internal;
	}

	return function mergedRowActionStyling(params) {
		const internalState = internal(params);
		const consumerState = consumer(params);

		if (internalState?.hidden === true) {
			return internalState;
		}

		return {
			...consumerState,
			disabled: internalState?.disabled ?? consumerState?.disabled
		};
	};
}
