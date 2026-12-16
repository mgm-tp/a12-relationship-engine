// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React from "react";

import type { JSONDocument, OverviewModel, OverviewEngineApi } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import type { DualPaneNG } from "../dualPane/DualPane.js";

import { mergeRowActionStylings } from "./mergeRowActionStylings.js";

/** Caller-supplied row action styling callback with pane context. */
type RowActionStylingWithPane = (
	params: { row: JSONDocument; button: OverviewModel.Button } & DualPaneNG.PaneContext
) => OverviewEngineApi.RowActionStyling.IndividualRowActionState | undefined;

/** Row action styling for one pane: the internal and caller-supplied stylings merged, then gated read-only. @internal */
export function useRowActionStyling(
	internal: OverviewEngineApi.RowActionStyling,
	rowActionStyling: RowActionStylingWithPane | undefined,
	pane: DualPaneNG.PaneContext["pane"],
	readonly: boolean
): OverviewEngineApi.RowActionStyling {
	return React.useMemo(
		function composeRowActionStyling() {
			const merged = mergeRowActionStylings(
				internal,
				rowActionStyling ? (params) => rowActionStyling({ ...params, pane }) : undefined
			);

			if (!readonly) {
				return merged;
			}

			return function readonlyRowActionStyling(params) {
				const state = merged(params);

				return state?.hidden === true ? state : { ...state, disabled: true };
			};
		},
		[internal, rowActionStyling, pane, readonly]
	);
}
