// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { Activity } from "@com.mgmtp.a12.client/client-core";
import { LoggerFactory } from "@com.mgmtp.a12.utils/utils-logging";

import { RelationshipEngineDataHolder, isNestedInstanceId } from "../../../../store/index.js";

const logger = LoggerFactory.getLogger("RelationshipEngine.overview.findMatchingDataHolder");

/** Resolves the RE data holder for a `loadListDocuments` request: exact by `dataHolderDescriptor`, else by Overview Model id, preferring a host instance over a nested edit-dialog one (A12RE-332). @internal */
export function findMatchingDataHolder(
	dataHolders: Activity.DataHolder[],
	overviewModelId: string,
	dataHolderDescriptor: Activity.DataHolderDescriptor | undefined
): Activity.DataHolder | undefined {
	if (dataHolderDescriptor) {
		return dataHolders.find(Activity.DataHolder.hasDescriptor(dataHolderDescriptor));
	}

	const matches = dataHolders.filter(function matchesOverviewModel(dh): dh is ItemsDataHolder {
		if (!RelationshipEngineDataHolder.Slices.isInstance(dh.slices)) {
			return false;
		}

		const component = dh.slices.uiConfiguration.component;

		if (!component) {
			return false;
		}

		if (RelationshipEngineDataHolder.SelectedItemsDataHolder.isInstance(dh)) {
			return component.selectedItemsOverviewModel === overviewModelId;
		}

		if (RelationshipEngineDataHolder.AvailableItemsDataHolder.isInstance(dh)) {
			return component.availableItemsOverviewModel === overviewModelId;
		}

		return false;
	});

	if (matches.length <= 1) {
		return matches[0];
	}

	warnAmbiguousOverviewModel(overviewModelId, matches);

	return (
		matches.find(function isHostInstance(dh) {
			return !isNestedInstanceId(dh.descriptor.instanceId);
		}) ?? matches[0]
	);
}

type ItemsDataHolder =
	| RelationshipEngineDataHolder.SelectedItemsDataHolder
	| RelationshipEngineDataHolder.AvailableItemsDataHolder;

function warnAmbiguousOverviewModel(overviewModelId: string, matches: ItemsDataHolder[]): void {
	const instanceIds = matches.map(function toInstanceId(dh) {
		return dh.descriptor.instanceId;
	});

	logger.warn(
		`Relationship Engine: overview model "${overviewModelId}" matches several data holders ` +
			`(${instanceIds.join(", ")}) and the request carried no dataHolderDescriptor. ` +
			`Resolving to the host instance; pass a dataHolderDescriptor to address a specific instance.`
	);
}
