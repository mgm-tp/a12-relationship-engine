// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

import type React from "react";

import { type WidgetMap, DefaultWidgetMap } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import { Pagination, type PaginationProps } from "@com.mgmtp.a12.widgets/widgets-core";

function InputPagination(props: PaginationProps): React.ReactNode {
	return <Pagination {...props} type="input" />;
}

const INPUT_PAGINATION_WIDGET_MAP: WidgetMap = { ...DefaultWidgetMap, Pagination: InputPagination };

/**
 * Returns a stable reference, so the Overview Engine's widget-map memo is not busted on every render.
 *
 * @internal
 */
export function paginationWidgetMap(paginationType: "default" | "input" | undefined): WidgetMap | undefined {
	return paginationType === "input" ? INPUT_PAGINATION_WIDGET_MAP : undefined;
}
