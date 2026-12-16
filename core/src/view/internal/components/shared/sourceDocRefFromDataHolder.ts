// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Activity } from "@com.mgmtp.a12.client/client-core";

import { RelationshipEngineDataHolder } from "../../../../store/index.js";

/**
 * Reads a relationship data holder's persisted source document reference; `undefined` while the
 * data holder or its source is unresolved. Fallback policy is the caller's (see `useSourceDocRefForDescriptor`).
 * @internal
 */
export function sourceDocRefFromDataHolder(dataHolder?: Activity.DataHolder): string | undefined {
	if (!RelationshipEngineDataHolder.Slices.isInstance(dataHolder?.slices)) {
		return undefined;
	}

	return dataHolder.slices.sourceEntity.docRef ?? undefined;
}
