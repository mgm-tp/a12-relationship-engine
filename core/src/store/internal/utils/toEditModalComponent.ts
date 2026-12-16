// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { RelationshipUiModel } from "../../../models/index.js";

/** @internal */
export function toEditModalComponent(
	hostComponent: RelationshipUiModel.ComponentConfiguration
): RelationshipUiModel.ComponentConfiguration | undefined {
	const { editConfiguration } = hostComponent;

	if (!editConfiguration) {
		return undefined;
	}

	return {
		componentType: "DualPaneSelection",
		selectedItemsOverviewModel: editConfiguration.selectedItemsOverviewModel,
		availableItemsOverviewModel: editConfiguration.availableItemsOverviewModel,
		linkFormModel: hostComponent.linkFormModel,
		height: editConfiguration.height
	};
}
