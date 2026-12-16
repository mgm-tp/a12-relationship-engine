// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React from "react";

import type { JSONDocument } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import type { RowStyles, RowStyleGetter } from "@com.mgmtp.a12.widgets/widgets-core";

import type { DualPaneNG } from "../dualPane/DualPane.js";

import { mergeRowStyleGetters } from "./mergeRowStyleGetters.js";

/** Caller-supplied row styling callback with pane context. */
type PaneAwareRowStyling = (params: { row: JSONDocument; rowIndex: number } & DualPaneNG.PaneContext) => RowStyles;

/** Row styling for one pane: the internal and caller-supplied getters merged, then gated read-only. @internal */
export function useRowStyling(
	internal: RowStyleGetter<JSONDocument>,
	rowStyling: PaneAwareRowStyling | undefined,
	pane: DualPaneNG.PaneContext["pane"],
	readonly: boolean
): RowStyleGetter<JSONDocument> {
	return React.useMemo(
		function composeRowStyling() {
			const merged = mergeRowStyleGetters(
				internal,
				rowStyling ? (params) => rowStyling({ ...params, pane }) : undefined
			);

			if (!readonly) {
				return merged;
			}

			return function readonlyRowStyling(params) {
				return { ...merged(params), interactive: false };
			};
		},
		[internal, rowStyling, pane, readonly]
	);
}
