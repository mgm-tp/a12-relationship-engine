// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Activity } from "@com.mgmtp.a12.client/client-core";

import type { RelationshipEngineDataHolder } from "../../dataHolder.js";

/**
 * @internal Options for {@link updates}.
 */
export interface UpdatesOptions {
	/** When set, overrides the fallback chain for all holders (e.g. newly saved instance docRef). */
	readonly overrideDocRef?: string;
}

/**
 * A data holder that carries a sourceEntity (both overview and dropdown holders share this shape).
 * @internal
 */
export type SourceEntityHolder = (
	| RelationshipEngineDataHolder.InstanceDataHolder
	| RelationshipEngineDataHolder.DropdownSelectionDataHolder
) & {
	slices: { sourceEntity: { docRef: string | null; role: string } };
};

/**
 * A resolved source entity update for a single data holder.
 * @internal
 */
export interface SourceEntityUpdate {
	readonly descriptor: Activity.DataHolderDescriptor;
	readonly sourceEntity: { docRef: string | null; role: string };
}
