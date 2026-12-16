// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { DefaultWidgetMap as OEDefaultWidgetMap } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import { Autocomplete } from "@com.mgmtp.a12.widgets/widgets-core";

import type { ComponentMap } from "./componentMap.js";
import { DropDownNG as DefaultDropDown } from "./components/dropdown/DropDown.js";
import { DualPaneNG as DefaultDualPane } from "./components/dualPane/DualPane.js";
import { OverviewEngineNG } from "./components/overviewEngine/OverviewEngine.js";
import { ButtonNG as DefaultButton } from "./components/shared/Button.js";
import { TableListNG as DefaultTableList } from "./components/tableList/TableList.js";
import type { WidgetMap } from "./widgetMap.js";

/**
 * Spread this with your own overrides to build a complete {@link ComponentMap}.
 * @experimental
 */
export const DefaultComponentMap: ComponentMap = {
	DualPane: DefaultDualPane,
	TableList: DefaultTableList,
	DropDown: DefaultDropDown,
	OverviewEngine: OverviewEngineNG,
	Button: DefaultButton
};

/**
 * Spread this with your own overrides to build a complete {@link WidgetMap}.
 * @experimental
 */
export const DefaultWidgetMap: WidgetMap = {
	...OEDefaultWidgetMap,
	Autocomplete
};
