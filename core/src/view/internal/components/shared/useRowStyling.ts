/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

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
