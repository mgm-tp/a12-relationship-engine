// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type React from "react";

import type { DropDownNG as DefaultDropDown } from "./components/dropdown/DropDown.js";
import type { DualPaneNG as DefaultDualPane } from "./components/dualPane/DualPane.js";
import type { OverviewEngineNG } from "./components/overviewEngine/OverviewEngine.js";
import type { ButtonNG as DefaultButton } from "./components/shared/Button.js";
import type { TableListNG as DefaultTableList } from "./components/tableList/TableList.js";

/**
 * Component map for Relationship Engine.
 * @experimental
 */
export interface ComponentMap {
	/** The DualPane selection component. */
	readonly DualPane: React.ComponentType<DefaultDualPane.Props>;

	/** The TableList component. */
	readonly TableList: React.ComponentType<DefaultTableList.Props>;

	/** The Dropdown selection component. */
	readonly DropDown: React.ComponentType<DefaultDropDown.Props>;

	/** Generic OverviewEngineNG wrapper used inside DualPane and TableList. */
	readonly OverviewEngine: React.ComponentType<OverviewEngineNG.Props>;

	/** Button renderer for a single `ButtonElement` from the UI model. */
	readonly Button: React.ComponentType<DefaultButton.Props>;
}
