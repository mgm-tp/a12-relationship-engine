// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, expect, it } from "vitest";

import type { RelationshipUiModel } from "../../../models/index.js";

import { toEditModalComponent } from "./toEditModalComponent.js";

describe("toEditModalComponent", () => {
	it("returns undefined when the host component has no editConfiguration", () => {
		const hostComponent: RelationshipUiModel.ComponentConfiguration = {
			componentType: "TableList",
			selectedItemsOverviewModel: "HostSelected"
		};

		expect(toEditModalComponent(hostComponent)).toBeUndefined();
	});

	it("builds a DualPaneSelection component from the host's edit configuration when present", () => {
		const hostComponent: RelationshipUiModel.ComponentConfiguration = {
			componentType: "TableList",
			selectedItemsOverviewModel: "HostSelected",
			linkFormModel: "HostLinkFormModel",
			editConfiguration: {
				selectedItemsOverviewModel: "EditSelected",
				availableItemsOverviewModel: "EditAvailable",
				height: "60vh"
			}
		};

		expect(toEditModalComponent(hostComponent)).toEqual({
			componentType: "DualPaneSelection",
			selectedItemsOverviewModel: "EditSelected",
			availableItemsOverviewModel: "EditAvailable",
			linkFormModel: "HostLinkFormModel",
			height: "60vh"
		});
	});
});
