// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type React from "react";

import type { WidgetMap as OEWidgetMap } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import type { AutocompleteProps } from "@com.mgmtp.a12.widgets/widgets-core";

/**
 * Widget map for Relationship Engine.
 * Extends OE's WidgetMap with RE-specific widgets.
 *
 * The OE widgets are passed through to OE ViewComponents inside DualPane/TableList.
 * RE-specific widgets (Autocomplete, etc.) are used by RE component directly.
 *
 * OE's ViewComponent still accepts its own widgetMap prop for deeper
 * per-instance customization; this outer layer provides a convenient
 * single override point.
 * @experimental
 */
export interface WidgetMap extends OEWidgetMap {
	/** The Autocomplete widget used by DropDownSelection. */
	readonly Autocomplete: React.ComponentType<AutocompleteProps>;
}
