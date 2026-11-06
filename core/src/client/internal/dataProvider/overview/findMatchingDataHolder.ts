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

import { Activity } from "@com.mgmtp.a12.client/client-core";

import { RelationshipEngineDataHolder } from "../../../../store/index.js";

/**
 * Resolves the RE data holder for a `loadListDocuments` request: by `dataHolderDescriptor` when
 * given (exact, collision-free — `descriptorForwardingDataLoader` supplies it), else by
 * overview-model id, which collides on the FIRST holder when siblings share an overview model.
 * @internal
 */
export function findMatchingDataHolder(
	dataHolders: Activity.DataHolder[],
	overviewModelId: string,
	dataHolderDescriptor: Activity.DataHolderDescriptor | undefined
): Activity.DataHolder | undefined {
	if (dataHolderDescriptor) {
		return dataHolders.find(Activity.DataHolder.hasDescriptor(dataHolderDescriptor));
	}

	return dataHolders.find((dh) => {
		if (!RelationshipEngineDataHolder.Slices.isInstance(dh.slices)) {
			return false;
		}

		const { uiConfiguration } = dh.slices;
		const component = uiConfiguration.component;

		if (!component) {
			return false;
		}

		if (RelationshipEngineDataHolder.SelectedItemsDataHolder.isInstance(dh)) {
			const linkModel = component.selectedItemsOverviewModel;
			const editLinkModel = component.editConfiguration?.selectedItemsOverviewModel;

			return linkModel === overviewModelId || editLinkModel === overviewModelId;
		}

		if (RelationshipEngineDataHolder.AvailableItemsDataHolder.isInstance(dh)) {
			const availableModel =
				component.availableItemsOverviewModel ?? component.editConfiguration?.availableItemsOverviewModel;

			return availableModel === overviewModelId;
		}

		return false;
	});
}
